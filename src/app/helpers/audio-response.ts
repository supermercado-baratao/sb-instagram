import { parseByteRange } from './byte-range'

// A player only seeks, and Safari only plays, when the server answers ranges
export const getAudioResponse = (
  request: Request,
  audio: Uint8Array,
  { contentType, cacheControl }: { contentType: string; cacheControl: string }
) => {
  const headers = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl
  }
  const range = parseByteRange(request.headers.get('range'), audio.length)
  if (!range) return new Response(new Uint8Array(audio), { headers })
  return new Response(
    new Uint8Array(audio.subarray(range.start, range.end + 1)),
    {
      status: 206,
      headers: {
        ...headers,
        'Content-Range': `bytes ${range.start}-${range.end}/${audio.length}`
      }
    }
  )
}
