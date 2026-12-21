import {
  findGenerationByParams,
  IMMUTABLE_CACHE_CONTROL
} from '@/app/(pages)/historico/[id]/generation-route'
import { getAudioResponse } from '@/app/helpers/audio-response'
import { generationModel } from '@/models/generation/model'

export const GET = async (
  request: Request,
  { params }: RouteContext<'/historico/[id]/locucao/[block]'>
) => {
  const generation = await findGenerationByParams(params)
  const { block } = await params
  const mp3 =
    generation &&
    (await generationModel.readVoiceAudio(generation, Number(block)))
  if (!mp3) return new Response(null, { status: 404 })
  return getAudioResponse(request, mp3, {
    contentType: 'audio/mpeg',
    // The URL carries when the audio was recorded
    cacheControl: IMMUTABLE_CACHE_CONTROL
  })
}
