import {
  findGenerationByParams,
  IMMUTABLE_CACHE_CONTROL
} from '@/app/(pages)/historico/[id]/generation-route'
import { parseByteRange } from '@/app/helpers/byte-range'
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

  const headers = {
    'Content-Type': 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    // The URL carries when the audio was recorded
    'Cache-Control': IMMUTABLE_CACHE_CONTROL
  }
  // A player only seeks, and Safari only plays, when the server answers ranges
  const range = parseByteRange(request.headers.get('range'), mp3.length)
  if (!range) return new Response(new Uint8Array(mp3), { headers })
  return new Response(
    new Uint8Array(mp3.subarray(range.start, range.end + 1)),
    {
      status: 206,
      headers: {
        ...headers,
        'Content-Range': `bytes ${range.start}-${range.end}/${mp3.length}`
      }
    }
  )
}
