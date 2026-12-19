import { findGenerationByParams } from '@/app/(pages)/historico/[id]/generation-route'
import { generationModel } from '@/models/generation/model'
import { getVoiceArchiveName } from '@/models/generation/voice-audio'

export const GET = async (
  _request: Request,
  { params }: RouteContext<'/historico/[id]/locucao.zip'>
) => {
  const generation = await findGenerationByParams(params)
  const zip =
    generation && (await generationModel.createVoiceArchive(generation))
  if (!zip) return new Response(null, { status: 404 })

  return new Response(new Uint8Array(zip), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${getVoiceArchiveName(generation.number)}"`,
      // Unlike the arts, an audio can be recorded again
      'Cache-Control': 'no-cache'
    }
  })
}
