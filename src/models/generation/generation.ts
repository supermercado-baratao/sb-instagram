import {
  DEFAULT_POSTER_FORMAT,
  type PosterFormat
} from '@/models/poster/poster'
import type { RadioScript } from '@/models/radio-ad/radio-script'

import type { ScriptEdit } from './script-edits'
import type { VoiceAudio, VoiceCommercial } from './voice-audio'

export type Generation = {
  id: number
  number: number
  pageCount: number
  // Generations recorded before #142 only have the feed arts
  hasStories: boolean
  // Read from the stored export, so a generation keeps the validity it was generated with
  validUntil: string | null
  // As generated; the store's edits (#188) are applied by getGenerationScript
  radioScript: RadioScript | null
  scriptEdits: ScriptEdit[]
  voiceAudios: VoiceAudio[]
  // Null until the store mixes it (#74)
  voiceCommercial: VoiceCommercial | null
  createdAt: Date
}

export const GENERATION_PDF_FILE_NAME = 'paginas.pdf'

// The feed keeps the name it had before Stories, so older generations and archives still match
const pageFileSuffixes: Record<PosterFormat, string> = {
  feed: '',
  story: '-stories'
}

export const getGenerationPageFileName = (
  pageNumber: number,
  format: PosterFormat = DEFAULT_POSTER_FORMAT
) => `pagina-${pageNumber}${pageFileSuffixes[format]}.png`

export const hasGenerationFormat = (
  generation: Pick<Generation, 'hasStories'>,
  format: PosterFormat
) => format === 'feed' || generation.hasStories

export const isGenerationPageNumber = (
  generation: Pick<Generation, 'pageCount'>,
  pageNumber: number
) =>
  Number.isSafeInteger(pageNumber) &&
  pageNumber >= 1 &&
  pageNumber <= generation.pageCount

export const getPagesArchiveName = (number: number, format: PosterFormat) =>
  `oferta-${number}-artes${pageFileSuffixes[format]}.zip`
