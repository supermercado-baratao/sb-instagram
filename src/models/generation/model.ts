import 'server-only'

import { randomUUID } from 'node:crypto'

import { zipSync } from 'fflate'

import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  createFolder,
  generationsDirectory,
  getGenerationFilePath,
  getGenerationFolder,
  getTemporaryGenerationFolder,
  hasFolder,
  moveToGenerationFolder,
  readGenerationFile,
  removeFolder,
  removeFolderFile,
  removeTemporaryGenerationFolders,
  renameFolderFile,
  writeFolderFile
} from '@/infra/generation-files'
import { offerRenderer } from '@/infra/poster-renderer'
import { brandModel } from '@/models/brand/model'
import { offerModel } from '@/models/offer/model'
import { getOfferExport } from '@/models/offer/offer-export'
import {
  DEFAULT_POSTER_FORMAT,
  type PosterFormat,
  posterFormats
} from '@/models/poster/poster'
import { productModel } from '@/models/product/model'
import { radioAdModel } from '@/models/radio-ad/model'
import { getRadioScript } from '@/models/radio-ad/radio-script'
import { radioScriptSchema } from '@/models/radio-ad/schema'
import { generationRepo } from '@/repositories/generation-repo'

import {
  type Generation,
  GENERATION_PDF_FILE_NAME,
  getGenerationPageFileName,
  hasGenerationFormat,
  isGenerationPageNumber
} from './generation'
import {
  appendGenerationPages,
  getGenerationPages,
  getGenerationPagesFromExport,
  resolveGenerationProduct,
  selectGenerationPages
} from './pages'
import {
  copyPagesSchema,
  generationIdSchema,
  type GenerationPage,
  generationPagesSchema,
  saveScriptEditSchema
} from './schema'
import {
  getGenerationScript,
  getOriginalBlockText,
  scriptEditsSchema,
  setScriptEdit
} from './script-edits'
import {
  getVoiceAudioFileName,
  listVoiceBlocks,
  setVoiceAudio,
  VOICE_COMMERCIAL_FILE_NAME,
  type VoiceAudio,
  voiceAudiosSchema,
  type VoiceCommercial,
  voiceCommercialSchema
} from './voice-audio'

export type OfferRenderer = {
  renderPage: (
    pageNumber: number,
    format: (typeof posterFormats)[number]
  ) => Promise<Uint8Array>
  renderPdf: () => Promise<Uint8Array>
}

type GenerationOptions = { directory?: string }

const MISSING_GENERATION_MESSAGE = 'Esta oferta gerada não existe mais.'

type GenerationRow = Omit<
  Generation,
  'radioScript' | 'scriptEdits' | 'voiceAudios' | 'voiceCommercial'
> & {
  radioScript: unknown
  scriptEdits: unknown
  voiceAudios: unknown
  voiceCommercial: unknown
}

// The script and the audios are stored JSON, so what isn't one is shown as none
const toGeneration = ({
  radioScript,
  scriptEdits,
  voiceAudios,
  voiceCommercial,
  ...row
}: GenerationRow): Generation => ({
  ...row,
  radioScript: radioScriptSchema.safeParse(radioScript).data ?? null,
  scriptEdits: scriptEditsSchema.safeParse(scriptEdits).data ?? [],
  voiceAudios: voiceAudiosSchema.safeParse(voiceAudios).data ?? [],
  voiceCommercial: voiceCommercialSchema.safeParse(voiceCommercial).data ?? null
})

const list = (database: Database): Generation[] =>
  generationRepo.list(database).map((row) => toGeneration(row))

// The id comes from the URL, so anything but a generation's id finds nothing
const findById = (database: Database, id: unknown): Generation | undefined => {
  const parsed = generationIdSchema.safeParse(id)
  const row = parsed.success
    ? generationRepo.findById(database, parsed.data)
    : undefined
  return row && toGeneration(row)
}

const findExport = (database: Database, id: number) =>
  generationRepo.findTexts(database, id)?.offerExport

const findTexts = (database: Database, id: number) =>
  generationRepo.findTexts(database, id)

const readFile = (
  generationId: number,
  fileName: string,
  { directory = generationsDirectory }: GenerationOptions = {}
) => readGenerationFile(generationId, fileName, directory)

const readPage = (
  generation: Generation,
  pageNumber: number,
  format: PosterFormat = DEFAULT_POSTER_FORMAT,
  options: GenerationOptions = {}
) =>
  isGenerationPageNumber(generation, pageNumber) &&
  hasGenerationFormat(generation, format)
    ? readFile(
        generation.id,
        getGenerationPageFileName(pageNumber, format),
        options
      )
    : undefined

const readPdf = (generation: Generation, options: GenerationOptions = {}) =>
  readFile(generation.id, GENERATION_PDF_FILE_NAME, options)

// PNG is already compressed, so the files are only stored
const createPagesArchive = async (
  generation: Generation,
  format: PosterFormat = DEFAULT_POSTER_FORMAT,
  options: GenerationOptions = {}
) => {
  if (!hasGenerationFormat(generation, format)) return
  const files: Record<string, Uint8Array> = {}
  for (let pageNumber = 1; pageNumber <= generation.pageCount; pageNumber++) {
    const png = await readPage(generation, pageNumber, format, options)
    if (!png) return
    files[getGenerationPageFileName(pageNumber, format)] = png
  }
  return zipSync(files, { level: 0 })
}

// A generation recorded before #119 has no pages of its own, so they are rebuilt from its export
const findPages = (
  database: Database,
  id: number
): GenerationPage[] | undefined => {
  const row = generationRepo.findTexts(database, id)
  if (!row) return
  if (row.pages !== null) {
    const parsed = generationPagesSchema.safeParse(row.pages)
    return parsed.success ? parsed.data : undefined
  }
  try {
    return getGenerationPagesFromExport(JSON.parse(row.offerExport))
  } catch {
    return
  }
}

export type CopyGenerationPagesResult = {
  status: 'copied'
  pageCount: number
  missingProductCount: number
}

// The generation never changes: its pages are appended to the current offer, which keeps the
// version it replaces, so "Voltar à versão anterior" undoes the copy
const copyPages = (
  database: Database,
  input: { id: unknown; pageNumbers: unknown }
): CopyGenerationPagesResult => {
  const { id, pageNumbers } = copyPagesSchema.parse(input)
  const pages = findPages(database, id)
  const selected = pages && selectGenerationPages(pages, pageNumbers)
  const offer = offerModel.findCurrent(database)
  const templateIds = brandModel
    .listTemplates(database)
    .map((template) => template.id)
  if (!selected || !offer || templateIds.length === 0) {
    throw new AppError(
      'Não foi possível copiar estas artes. Recarregue a página e tente de novo.'
    )
  }

  const { content, missingProductCount } = appendGenerationPages(
    offer,
    selected,
    {
      templateIds,
      findProduct: (item) =>
        resolveGenerationProduct(
          item,
          (productId) => productModel.findById(database, productId),
          (codes) => productModel.findWithCodes(database, codes)
        )
    }
  )
  // Appended to the offer as it is now, so it never refuses; an editor opened before then must reload
  offerModel.save(database, content, offerModel.findVersion(database))
  return { status: 'copied', pageCount: selected.length, missingProductCount }
}

type GenerationValues = Omit<
  Parameters<typeof generationRepo.insert>[1],
  'id' | 'number'
>

// The number is the next one of this instance, and the files only take the generation's id once
// its row exists, so a failure halfway never leaves a generation with missing files
const record = async (
  database: Database,
  temporary: string,
  getValues: (transaction: Database) => GenerationValues,
  directory = generationsDirectory
): Promise<Generation> => {
  const generation = toGeneration(
    database.transaction((transaction) =>
      generationRepo.insert(transaction, {
        ...getValues(transaction),
        number: generationRepo.findLastNumber(transaction) + 1
      })
    )
  )

  try {
    await moveToGenerationFolder(temporary, generation.id, directory)
  } catch (error) {
    generationRepo.deleteById(database, generation.id)
    throw error
  }
  return generation
}

const create = async (
  database: Database,
  renderer: OfferRenderer = offerRenderer,
  { directory = generationsDirectory }: GenerationOptions = {}
): Promise<Generation> => {
  const offer = offerModel.findCurrent(database)
  if (!offer) throw new AppError('Salve a oferta antes de gerar.')

  const temporary = getTemporaryGenerationFolder(randomUUID(), directory)
  await createFolder(temporary)
  try {
    // One page at a time, so a long offer doesn't open a Chromium tab per page at once
    for (const index of offer.pages.keys()) {
      const pageNumber = index + 1
      for (const format of posterFormats) {
        await writeFolderFile(
          temporary,
          getGenerationPageFileName(pageNumber, format.id),
          await renderer.renderPage(pageNumber, format)
        )
      }
    }
    await writeFolderFile(
      temporary,
      GENERATION_PDF_FILE_NAME,
      await renderer.renderPdf()
    )

    return await record(
      database,
      temporary,
      (transaction) => ({
        // Indented, since the store opens the file to read or edit it by hand
        offerExport: JSON.stringify(getOfferExport(offer), null, 2),
        pageCount: offer.pages.length,
        hasStories: true,
        pages: getGenerationPages(offer),
        radioScript: getRadioScript(
          offer,
          radioAdModel.findTemplate(transaction),
          radioAdModel.listPronunciations(transaction)
        )
      }),
      directory
    )
  } catch (error) {
    await removeFolder(temporary)
    throw error
  }
}

// Only the recorded block's audio changes (#73). The generation may have been deleted while the
// voice service worked
const saveVoiceAudio = async (
  database: Database,
  id: number,
  audio: VoiceAudio,
  mp3: Uint8Array,
  { directory = generationsDirectory }: GenerationOptions = {}
) => {
  const folder = getGenerationFolder(id, directory)
  if (!findById(database, id) || !(await hasFolder(folder))) {
    throw new AppError(MISSING_GENERATION_MESSAGE)
  }
  await writeFolderFile(folder, getVoiceAudioFileName(audio.block), mp3)
  database.transaction((transaction) => {
    const generation = findById(transaction, id)
    if (!generation) throw new AppError(MISSING_GENERATION_MESSAGE)
    generationRepo.updateVoiceAudios(
      transaction,
      id,
      setVoiceAudio(generation.voiceAudios, audio)
    )
  })
}

const readVoiceAudio = (
  generation: Generation,
  block: number,
  options: GenerationOptions = {}
) =>
  generation.voiceAudios.some((audio) => audio.block === block)
    ? readFile(generation.id, getVoiceAudioFileName(block), options)
    : undefined

const getVoiceAudioPath = (
  generation: Generation,
  block: number,
  { directory = generationsDirectory }: GenerationOptions = {}
) =>
  getGenerationFilePath(generation.id, getVoiceAudioFileName(block), directory)

// Where the mixer writes, apart from the current commercial, which stays until the new one is
// ready
const getTemporaryCommercialPath = (
  generation: Generation,
  { directory = generationsDirectory }: GenerationOptions = {}
) => {
  const fileName = `.comercial-${randomUUID()}.mp3`
  return {
    fileName,
    file: getGenerationFilePath(generation.id, fileName, directory)
  }
}

// The generation may have been deleted while the commercial was mixed
const saveVoiceCommercial = async (
  database: Database,
  id: number,
  commercial: VoiceCommercial,
  temporaryFileName: string,
  { directory = generationsDirectory }: GenerationOptions = {}
) => {
  const folder = getGenerationFolder(id, directory)
  if (!findById(database, id) || !(await hasFolder(folder))) {
    throw new AppError(MISSING_GENERATION_MESSAGE)
  }
  await renameFolderFile(folder, temporaryFileName, VOICE_COMMERCIAL_FILE_NAME)
  generationRepo.updateVoiceCommercial(database, id, commercial)
}

const discardTemporaryCommercial = async (
  id: number,
  temporaryFileName: string,
  { directory = generationsDirectory }: GenerationOptions = {}
) => {
  try {
    await removeFolderFile(
      getGenerationFolder(id, directory),
      temporaryFileName
    )
  } catch {
    // Nothing was written, or the generation is gone
  }
}

const readVoiceCommercial = (
  generation: Generation,
  options: GenerationOptions = {}
) =>
  generation.voiceCommercial
    ? readFile(generation.id, VOICE_COMMERCIAL_FILE_NAME, options)
    : undefined

// In the script's order; MP3 is already compressed, so the files are only stored
const createVoiceArchive = async (
  generation: Generation,
  options: GenerationOptions = {}
) => {
  const files: Record<string, Uint8Array> = {}
  const blocks = listVoiceBlocks(getGenerationScript(generation))
  for (const { block } of blocks) {
    const mp3 = await readVoiceAudio(generation, block, options)
    if (mp3) files[getVoiceAudioFileName(block)] = mp3
  }
  return Object.keys(files).length > 0
    ? zipSync(files, { level: 0 })
    : undefined
}

// Only the store's text of one block changes (#188); the generated script stays, so the original
// can be restored
const saveScriptEdit = (database: Database, input: unknown): Generation =>
  database.transaction((transaction) => {
    const { generationId, block, text } = saveScriptEditSchema.parse(input)
    const generation = findById(transaction, generationId)
    if (!generation) throw new AppError(MISSING_GENERATION_MESSAGE)
    const blocks = listVoiceBlocks(generation.radioScript)
    if (
      !generation.radioScript ||
      blocks.every((item) => item.block !== block)
    ) {
      throw new AppError(
        'Este trecho do roteiro não existe mais. Recarregue a página.'
      )
    }
    const edits = setScriptEdit(
      generation.scriptEdits,
      getOriginalBlockText(generation.radioScript, block),
      { block, text, editedAt: Date.now() }
    )
    if (!edits) return generation
    generationRepo.updateScriptEdits(transaction, generationId, edits)
    return { ...generation, scriptEdits: edits }
  })

const remove = async (
  database: Database,
  id: unknown,
  { directory = generationsDirectory }: GenerationOptions = {}
) => {
  const parsed = generationIdSchema.safeParse(id)
  if (!parsed.success || !generationRepo.deleteById(database, parsed.data)) {
    throw new AppError(MISSING_GENERATION_MESSAGE)
  }
  await removeFolder(getGenerationFolder(parsed.data, directory))
}

const removeUnfinished = (directory = generationsDirectory) =>
  removeTemporaryGenerationFolders(directory)

export const generationModel = {
  list,
  findById,
  saveScriptEdit,
  findExport,
  findTexts,
  readFile,
  readPage,
  readPdf,
  createPagesArchive,
  copyPages,
  record,
  create,
  saveVoiceAudio,
  readVoiceAudio,
  getVoiceAudioPath,
  getTemporaryCommercialPath,
  saveVoiceCommercial,
  discardTemporaryCommercial,
  readVoiceCommercial,
  createVoiceArchive,
  remove,
  removeUnfinished
}
