import { z } from 'zod'

import type { RadioScript } from '@/models/radio-ad/radio-script'

// The block of a generation recorded before the script was cut (#73): the whole text
export const WHOLE_SCRIPT_BLOCK = 0

// A block is named by the offer page it speaks, so the number is the one the store sees
export type VoiceBlock = { block: number; text: string }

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
