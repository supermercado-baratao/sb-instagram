import { z } from 'zod'

import type { RadioScript } from '@/models/radio-ad/radio-script'

import type { Generation } from './generation'
import { getGenerationScript, WHOLE_SCRIPT_BLOCK } from './script-edits'

// A block is named by the offer page it speaks, so the number is the one the store sees
export type VoiceBlock = { block: number; text: string }

// Takes the script with the store's edits (getGenerationScript), which is what the audios speak

const voiceAudioSchema = z.object({
  block: z.number().int().nonnegative(),
  voiceId: z.string(),
  voiceName: z.string(),
  modelId: z.string(),
  // Milliseconds, which also versions the file's URL
  createdAt: z.number()
})

export const voiceAudiosSchema = z.array(voiceAudioSchema)

export type VoiceAudio = z.infer<typeof voiceAudioSchema>

export const listVoiceBlocks = (script: RadioScript | null): VoiceBlock[] => {
  if (!script) return []
  const blocks = script.blocks
    ? script.blocks.map(({ pageNumber, text }) => ({ block: pageNumber, text }))
    : [{ block: WHOLE_SCRIPT_BLOCK, text: script.script }]
  return blocks.filter(({ text }) => text.trim() !== '')
}

export const getVoiceBlockLabel = (block: number) =>
  block === WHOLE_SCRIPT_BLOCK ? 'Roteiro completo' : `Arte ${block}`

export const getVoiceAudioFileName = (block: number) =>
  block === WHOLE_SCRIPT_BLOCK
    ? 'locucao-completa.mp3'
    : `locucao-arte-${block}.mp3`

export const setVoiceAudio = (audios: VoiceAudio[], audio: VoiceAudio) =>
  [...audios.filter(({ block }) => block !== audio.block), audio].toSorted(
    (first, second) => first.block - second.block
  )

export const getVoiceArchiveName = (number: number) =>
  `oferta-${number}-locucao.zip`

export const VOICE_COMMERCIAL_FILE_NAME = 'comercial.mp3'

// What the commercial was mixed from (#74), so a block recorded again later shows it outdated
const mixedAudioSchema = z.object({ block: z.number(), createdAt: z.number() })

export const voiceCommercialSchema = z.object({
  trackName: z.string(),
  audios: z.array(mixedAudioSchema),
  // Milliseconds, which also versions the file's URL
  createdAt: z.number()
})

export type VoiceCommercial = z.infer<typeof voiceCommercialSchema>

// Every block of the script has an audio, so the commercial can be mixed
export const hasEveryVoiceAudio = (
  generation: Pick<Generation, 'radioScript' | 'scriptEdits' | 'voiceAudios'>
) => {
  const recorded = new Set(generation.voiceAudios.map(({ block }) => block))
  const blocks = listVoiceBlocks(getGenerationScript(generation))
  return blocks.length > 0 && blocks.every(({ block }) => recorded.has(block))
}

const getAudioKey = ({
  block,
  createdAt
}: Pick<VoiceAudio, 'block' | 'createdAt'>) => `${block}:${createdAt}`

const mixedAudios = (commercial: VoiceCommercial) =>
  new Set(commercial.audios.map((audio) => getAudioKey(audio)))

export const isVoiceCommercialOutdated = ({
  voiceAudios,
  voiceCommercial
}: Pick<Generation, 'voiceAudios' | 'voiceCommercial'>) =>
  voiceCommercial !== null &&
  (voiceCommercial.audios.length !== voiceAudios.length ||
    voiceAudios.some(
      (audio) => !mixedAudios(voiceCommercial).has(getAudioKey(audio))
    ))

export const getVoiceCommercialDownloadName = (number: number) =>
  `oferta-${number}-comercial.mp3`
