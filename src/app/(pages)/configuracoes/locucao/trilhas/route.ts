import { revalidatePath } from 'next/cache'

import { VOICE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { toActionError } from '@/entry/action'
import { database } from '@/infra/database/client'
import { trackModel } from '@/models/track/model'
import type { UploadTrackResponse } from '@/models/track/track'

const respond = (body: UploadTrackResponse, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

// A Route Handler instead of a Server Action, whose body limit (next.config.ts) a track in WAV
// passes. The file is the body and its name goes in the query
export const POST = async (request: Request) => {
  if (!request.body) {
    return respond({ status: 'error', message: 'Escolha um arquivo.' }, 400)
  }
  try {
    const track = await trackModel.upload(database, {
      fileName: new URL(request.url).searchParams.get('nome'),
      body: request.body as unknown as AsyncIterable<Uint8Array>
    })
    revalidatePath(VOICE_SETTINGS_PATH)
    return respond({ status: 'saved', track })
  } catch (error) {
    const { error: result, expected } = toActionError(error, {
      fallback: 'Não foi possível enviar a trilha. Tente de novo.'
    })
    return respond(result, expected ? 400 : 500)
  }
}
