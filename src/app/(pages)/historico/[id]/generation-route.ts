import { database } from '@/infra/database/client'
import { generationModel } from '@/models/generation/model'
import { DEFAULT_POSTER_FORMAT, isPosterFormat } from '@/models/poster/poster'

// A generation never changes after it is written and its id is never reused (AUTOINCREMENT)
export const IMMUTABLE_CACHE_CONTROL = 'private, max-age=31536000, immutable'

export const findGenerationByParams = async (
  params: Promise<{ id: string }>
) => {
  const { id } = await params
  return generationModel.findById(database, Number(id))
}

// Undefined for an unknown format, so the route answers 404 instead of serving the feed
export const findRequestFormat = (request: Request) => {
  const format =
    new URL(request.url).searchParams.get('formato') ?? DEFAULT_POSTER_FORMAT
  return isPosterFormat(format) ? format : undefined
}
