import type { Generation } from '@/models/generation/generation'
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
