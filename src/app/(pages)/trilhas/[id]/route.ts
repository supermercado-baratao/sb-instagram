import { getAudioResponse } from '@/app/helpers/audio-response'
import { database } from '@/infra/database/client'
import { trackModel } from '@/models/track/model'

export const GET = async (
  request: Request,
  { params }: RouteContext<'/trilhas/[id]'>
) => {
  const { id } = await params
  const track = await trackModel.readFile(database, id)
  if (!track) return new Response(null, { status: 404 })
  return getAudioResponse(request, track.file, {
    contentType: track.contentType,
    // A track is never replaced, only removed, and a new upload takes a new random id
    cacheControl: 'private, max-age=31536000, immutable'
  })
}
