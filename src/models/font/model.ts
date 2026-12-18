import 'server-only'

import { randomUUID } from 'node:crypto'

import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  deleteFontFile,
  parseFontFile,
  readFontFile,
  saveFontFile
} from '@/infra/font-file'
import { fontRepo } from '@/repositories/font-repo'

import {
  FONT_MAX_MEGABYTES,
  getFontFormat,
  getFontName,
  measureFont,
  type StoreFont
} from './font'
import { fontIdSchema, fontMetricsSchema } from './schema'

type FontOptions = { fonts?: string }

// A row whose metrics no longer parse is left out, so the signs fall back to the default font.
// The id goes into the page's CSS, so it is checked too
const list = (database: Database): StoreFont[] =>
  fontRepo.list(database).flatMap(({ id, name, fileName, metrics }) => {
    const parsed = fontMetricsSchema.safeParse(metrics)
    return parsed.success && fontIdSchema.safeParse(id).success
      ? [{ id, name, fileName, metrics: parsed.data }]
      : []
  })

const INVALID_FONT =
  'Não foi possível ler a fonte. Envie um arquivo TTF, OTF, WOFF ou WOFF2.'

const upload = async (
  database: Database,
  file: unknown,
  options: FontOptions = {}
): Promise<StoreFont> => {
  if (!(file instanceof File) || file.size === 0) {
    throw new AppError('Escolha um arquivo de fonte.')
  }
  const format = getFontFormat(file.name)
  if (!format) throw new AppError(INVALID_FONT)
  if (file.size > FONT_MAX_MEGABYTES * 1024 * 1024) {
    throw new AppError(
      `A fonte precisa ter no máximo ${FONT_MAX_MEGABYTES} MB.`
    )
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  let info
  try {
    info = parseFontFile(bytes)
  } catch {
    throw new AppError(INVALID_FONT)
  }
  const measured = measureFont(info)
  if (measured.status === 'missing') {
    throw new AppError(
      `A fonte não tem ${measured.characters.join(' ')}, que as placas usam. Envie outra fonte.`
    )
  }
  const name = getFontName(info.family, info.style) || file.name
  if (list(database).some((font) => font.name === name)) {
    throw new AppError(`A fonte ${name} já foi enviada.`)
  }

  const id = randomUUID()
  const fileName = `${id}${format.extension}`
  await saveFontFile(fileName, bytes, options)
  try {
    fontRepo.insert(database, { id, name, fileName, metrics: measured.metrics })
  } catch (error) {
    await deleteFontFile(fileName, options)
    throw error
  }
  return { id, name, fileName, metrics: measured.metrics }
}

const findRow = (database: Database, id: unknown) => {
  const parsed = fontIdSchema.safeParse(id)
  return parsed.success ? fontRepo.findById(database, parsed.data) : undefined
}

// The signs that use it go back to the default font, so nothing else changes
const remove = async (
  database: Database,
  id: unknown,
  options: FontOptions = {}
) => {
  const row = findRow(database, id)
  if (!row) throw new AppError('Fonte não encontrada. Recarregue a página.')
  fontRepo.remove(database, row.id)
  await deleteFontFile(row.fileName, options)
}

const readFile = async (
  database: Database,
  id: unknown,
  options: FontOptions = {}
) => {
  const row = findRow(database, id)
  const format = row && getFontFormat(row.fileName)
  if (!row || !format) return
  try {
    return {
      file: await readFontFile(row.fileName, options),
      contentType: format.contentType
    }
  } catch {
    return
  }
}

export const fontModel = {
  list,
  upload,
  remove,
  readFile
}
