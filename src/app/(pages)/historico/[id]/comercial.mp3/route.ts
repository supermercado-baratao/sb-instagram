import {
  findGenerationByParams,
  IMMUTABLE_CACHE_CONTROL
} from '@/app/(pages)/historico/[id]/generation-route'
import { getAudioResponse } from '@/app/helpers/audio-response'
import { generationModel } from '@/models/generation/model'

export const GET = async (
  request: Request,
  { params }: RouteContext<'/historico/[id]/comercial.mp3'>
) => {
  const generation = await findGenerationByParams(params)
  const mp3 =
    generation && (await generationModel.readVoiceCommercial(generation))
  if (!mp3) return new Response(null, { status: 404 })
  return getAudioResponse(request, mp3, {
    contentType: 'audio/mpeg',
    // The URL carries when the commercial was mixed
    cacheControl: IMMUTABLE_CACHE_CONTROL
  })
}
