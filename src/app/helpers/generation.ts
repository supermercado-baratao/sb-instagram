import type { Generation } from '@/models/generation/generation'
import type {
  VoiceAudio,
  VoiceCommercial
} from '@/models/generation/voice-audio'
import {
  DEFAULT_POSTER_FORMAT,
  type PosterFormat
} from '@/models/poster/poster'

export const GENERATIONS_PATH = '/historico'

export const GENERATIONS_HEADING_ID = 'generations-heading'

export const getGenerationHref = (
  generation: Pick<Generation, 'id'>,
  file: string
) => `${GENERATIONS_PATH}/${generation.id}/${file}`

export const getGenerationVoiceHref = ({ id }: Pick<Generation, 'id'>) =>
  `${GENERATIONS_PATH}?audio=${id}`

const getFormatQuery = (format: PosterFormat) =>
  format === DEFAULT_POSTER_FORMAT ? '' : `?formato=${format}`

export const getGenerationPageHref = (
  generation: Pick<Generation, 'id'>,
  pageNumber: number,
  format: PosterFormat = DEFAULT_POSTER_FORMAT
) =>
  getGenerationHref(generation, `pagina/${pageNumber}${getFormatQuery(format)}`)

export const getGenerationPagesArchiveHref = (
  generation: Pick<Generation, 'id'>,
  format: PosterFormat
) => getGenerationHref(generation, `paginas.zip${getFormatQuery(format)}`)

// A new recording takes the block's place under the same path, so the URL carries when it was made
export const getVoiceAudioHref = (
  generation: Pick<Generation, 'id'>,
  { block, createdAt }: Pick<VoiceAudio, 'block' | 'createdAt'>
) => getGenerationHref(generation, `locucao/${block}?v=${createdAt}`)

export const getVoiceCommercialHref = (
  generation: Pick<Generation, 'id'>,
  { createdAt }: Pick<VoiceCommercial, 'createdAt'>
) => getGenerationHref(generation, `comercial.mp3?v=${createdAt}`)
