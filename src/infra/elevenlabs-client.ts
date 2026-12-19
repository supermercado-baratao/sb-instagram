export type ElevenLabsFailure =
  | 'unreachable'
  | 'unauthorized'
  | 'permission'
  | 'quota'
  | 'plan'
  | 'voice'
  | 'busy'
  | 'unavailable'

const API_URL = 'https://api.elevenlabs.io'

const LIST_TIMEOUT_MS = 15_000
// A round of a few thousand characters takes minutes on the expressive models
const SPEECH_TIMEOUT_MS = 5 * 60_000

const VOICES_PAGE_SIZE = '100'

export class ElevenLabsError extends Error {
  readonly name = 'ElevenLabsError'

  constructor(
    readonly failure: ElevenLabsFailure,
    options?: ErrorOptions
  ) {
    super(`ElevenLabs request failed: ${failure}`, options)
  }
}

// The same status covers several problems, told apart by the code inside `detail`, whose shape
// changes with the endpoint
const getFailure = (status: number, body: string): ElevenLabsFailure => {
  if (body.includes('quota_exceeded')) return 'quota'
  if (body.includes('missing_permissions')) return 'permission'
  if (status === 401) return 'unauthorized'
  if (status === 402) return 'plan'
  if (status === 403) return 'permission'
  if (status === 404 || body.includes('voice_not_found')) return 'voice'
  if (status === 429) return 'busy'
  return 'unavailable'
}

const readText = async (response: Response) => {
  try {
    return await response.text()
  } catch {
    return ''
  }
}

const request = async <TResult>(
  apiKey: string,
  path: string,
  read: (response: Response) => Promise<TResult>,
  { body, timeout = LIST_TIMEOUT_MS }: { body?: unknown; timeout?: number } = {}
): Promise<TResult> => {
  let response: Response
  try {
    response = await fetch(new URL(path, API_URL), {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'xi-api-key': apiKey,
        ...(body !== undefined && { 'Content-Type': 'application/json' })
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout)
    })
  } catch (error) {
    throw new ElevenLabsError('unreachable', { cause: error })
  }
  if (!response.ok) {
    const text = await readText(response)
    // The answer never holds the key, and tells what to fix for a failure the store can't name
    throw new ElevenLabsError(getFailure(response.status, text), {
      cause: new Error(`${response.status} ${text.slice(0, 500)}`)
    })
  }
  try {
    return await read(response)
  } catch (error) {
    throw new ElevenLabsError('unavailable', { cause: error })
  }
}

const readJson = (response: Response): Promise<unknown> => response.json()

export const fetchElevenLabsModels = (apiKey: string) =>
  request(apiKey, '/v1/models', readJson)

export const fetchElevenLabsVoices = (apiKey: string, pageToken?: string) => {
  const query = new URLSearchParams({
    page_size: VOICES_PAGE_SIZE,
    ...(pageToken && { next_page_token: pageToken })
  })
  return request(apiKey, `/v2/voices?${query}`, readJson)
}

export const createElevenLabsSpeech = (
  apiKey: string,
  { voiceId, modelId, text }: { voiceId: string; modelId: string; text: string }
) =>
  request(
    apiKey,
    `/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    async (response) => {
      const mp3 = new Uint8Array(await response.arrayBuffer())
      if (mp3.length === 0) throw new Error('Empty audio')
      return mp3
    },
    { body: { text, model_id: modelId }, timeout: SPEECH_TIMEOUT_MS }
  )
