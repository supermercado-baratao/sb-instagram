import 'server-only'

import type { z } from 'zod'

import type { Database } from '@/infra/database/relations'
import {
  createElevenLabsSpeech,
  ElevenLabsError,
  type ElevenLabsFailure,
  fetchElevenLabsModels,
  fetchElevenLabsVoices
} from '@/infra/elevenlabs-client'
import { AppError } from '@/infra/errors'
import { generationModel } from '@/models/generation/model'
import { getGenerationScript } from '@/models/generation/script-edits'
import {
  listVoiceBlocks,
  type VoiceAudio
} from '@/models/generation/voice-audio'
import { voiceRepo } from '@/repositories/voice-repo'

import {
  generateVoiceSchema,
  modelsResponseSchema,
  voiceConnectionSchema,
  voiceSettingsSchema,
  voicesResponseSchema
} from './schema'
import {
  countCharacters,
  DEFAULT_VOICE_MODEL_ID,
  exceedsModelLimit,
  type VoiceModelOption,
  type VoiceOption,
  type VoiceOptions,
  type VoiceSettings
} from './voice'

const FAILURE_MESSAGES: Record<ElevenLabsFailure | 'invalid', string> = {
  unreachable:
    'A ElevenLabs não respondeu. Confira a internet do computador onde o app está instalado e tente de novo.',
  unauthorized:
    'A ElevenLabs recusou a chave. Confira a chave em Configurações → Locução.',
  permission:
    'A chave da ElevenLabs não tem permissão para isso. Libere a leitura de vozes e modelos e a conversão de texto em fala.',
  quota:
    'Os créditos da ElevenLabs, ou o limite da chave, acabaram. Confira a conta na ElevenLabs.',
  plan: 'O plano da ElevenLabs não permite usar esta voz ou este modelo. Escolha outros.',
  voice:
    'A ElevenLabs não encontrou esta voz. Escolha outra na lista de vozes.',
  busy: 'A ElevenLabs está recebendo pedidos demais. Espere um pouco e tente de novo.',
  unavailable: 'A ElevenLabs respondeu com um erro. Tente de novo.',
  invalid: 'A ElevenLabs respondeu num formato que o app não entende.'
}

const MISSING_KEY_MESSAGE =
  'Configure a chave da ElevenLabs em Configurações → Locução.'

// Far above any real account, only so a wrong answer can't keep the pages coming
const MAX_VOICE_PAGES = 20

const toAppError = (error: unknown) => {
  if (!(error instanceof ElevenLabsError)) return error
  // The store's message doesn't say why, so the answer goes to the log
  if (error.failure === 'unavailable') console.error(error)
  return new AppError(FAILURE_MESSAGES[error.failure], { cause: error })
}

const findSettings = (database: Database): VoiceSettings => {
  const row = voiceRepo.findCurrent(database)
  return {
    voice:
      row?.voiceId && row.voiceName
        ? { id: row.voiceId, name: row.voiceName }
        : null,
    modelId: row?.modelId ?? DEFAULT_VOICE_MODEL_ID,
    hasApiKey: Boolean(row?.apiKey)
  }
}

const resolveApiKey = (
  database: Database,
  { apiKey, removeApiKey }: z.output<typeof voiceConnectionSchema>
) =>
  removeApiKey ? '' : apiKey || voiceRepo.findCurrent(database)?.apiKey || ''

const save = (database: Database, input: unknown): VoiceSettings => {
  const { voice, modelId, ...connection } = voiceSettingsSchema.parse(input)
  voiceRepo.write(database, {
    apiKey: resolveApiKey(database, connection),
    voiceId: voice?.id ?? null,
    voiceName: voice?.name ?? null,
    modelId
  })
  return findSettings(database)
}

const parseAnswer = <TSchema extends z.ZodType>(
  schema: TSchema,
  answer: unknown
): z.output<TSchema> => {
  const parsed = schema.safeParse(answer)
  if (!parsed.success) {
    throw new AppError(FAILURE_MESSAGES.invalid, { cause: parsed.error })
  }
  return parsed.data
}

const listModels = async (apiKey: string): Promise<VoiceModelOption[]> =>
  parseAnswer(modelsResponseSchema, await fetchElevenLabsModels(apiKey))
    .filter((model) => model.can_do_text_to_speech)
    .map((model) => ({
      id: model.model_id,
      name: model.name ?? model.model_id,
      maxCharacters: model.maximum_text_length_per_request ?? undefined
    }))

const listVoices = async (apiKey: string): Promise<VoiceOption[]> => {
  const voices: VoiceOption[] = []
  let pageToken: string | undefined
  for (let page = 0; page < MAX_VOICE_PAGES; page++) {
    const answer = parseAnswer(
      voicesResponseSchema,
      await fetchElevenLabsVoices(apiKey, pageToken)
    )
    voices.push(
      ...answer.voices.map((voice) => ({
        id: voice.voice_id,
        name: voice.name?.trim() || voice.voice_id,
        previewUrl: voice.preview_url ?? null
      }))
    )
    if (!answer.has_more || !answer.next_page_token) break
    pageToken = answer.next_page_token
  }
  return voices.toSorted((first, second) =>
    first.name.localeCompare(second.name, 'pt-BR')
  )
}

// Takes what the form holds, saved or not, so the store checks a key before saving it
const listOptions = async (
  database: Database,
  input: unknown
): Promise<VoiceOptions> => {
  const apiKey = resolveApiKey(database, voiceConnectionSchema.parse(input))
  if (apiKey === '') throw new AppError(MISSING_KEY_MESSAGE)
  try {
    const [voices, models] = await Promise.all([
      listVoices(apiKey),
      listModels(apiKey)
    ])
    return { voices, models }
  } catch (error) {
    throw toAppError(error)
  }
}

// Every recording is charged, so two people never record the same block at once
const recording = new Set<string>()

const generate = async (
  database: Database,
  input: unknown,
  options: { directory?: string } = {}
): Promise<VoiceAudio> => {
  const { generationId, block, voice, modelId } =
    generateVoiceSchema.parse(input)
  const apiKey = voiceRepo.findCurrent(database)?.apiKey
  if (!apiKey) throw new AppError(MISSING_KEY_MESSAGE)
  const generation = generationModel.findById(database, generationId)
  const text = listVoiceBlocks(
    generation ? getGenerationScript(generation) : null
  ).find((candidate) => candidate.block === block)?.text
  if (text === undefined) {
    throw new AppError(
      'Este trecho da locução não existe mais. Recarregue a página.'
    )
  }

  const key = `${generationId}:${block}`
  if (recording.has(key)) {
    throw new AppError('Este áudio já está sendo gerado. Espere terminar.')
  }
  recording.add(key)
  try {
    const models = await listModels(apiKey)
    const model = models.find(({ id }) => id === modelId)
    if (exceedsModelLimit(text, model)) {
      throw new AppError(
        `O texto tem ${countCharacters(text)} caracteres, e o modelo aceita até ${model?.maxCharacters}. Escolha outro modelo.`
      )
    }
    const mp3 = await createElevenLabsSpeech(apiKey, {
      voiceId: voice.id,
      modelId,
      text
    })
    const audio: VoiceAudio = {
      block,
      voiceId: voice.id,
      voiceName: voice.name,
      modelId,
      createdAt: Date.now()
    }
    await generationModel.saveVoiceAudio(
      database,
      generationId,
      audio,
      mp3,
      options
    )
    return audio
  } catch (error) {
    throw toAppError(error)
  } finally {
    recording.delete(key)
  }
}

export const voiceModel = {
  findSettings,
  save,
  listOptions,
  generate
}
