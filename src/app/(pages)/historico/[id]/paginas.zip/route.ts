import {
  findGenerationByParams,
  findRequestFormat,
  IMMUTABLE_CACHE_CONTROL
} from '@/app/(pages)/historico/[id]/generation-route'
import { getPagesArchiveName } from '@/models/generation/generation'
import { generationModel } from '@/models/generation/model'

export const GET = async (
  request: Request,
  { params }: RouteContext<'/historico/[id]/paginas.zip'>
) => {
  const generation = await findGenerationByParams(params)
  const format = findRequestFormat(request)
  if (!generation || !format) return new Response(null, { status: 404 })

  const zip = await generationModel.createPagesArchive(generation, format)
  if (!zip) return new Response(null, { status: 404 })

  return new Response(new Uint8Array(zip), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${getPagesArchiveName(generation.number, format)}"`,
      'Cache-Control': IMMUTABLE_CACHE_CONTROL
    }
  })
}
