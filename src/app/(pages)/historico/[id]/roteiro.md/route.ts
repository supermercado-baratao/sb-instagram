import {
  EDITABLE_CACHE_CONTROL,
  findGenerationByParams
} from '@/app/(pages)/historico/[id]/generation-route'
import { getGenerationScript } from '@/models/generation/script-edits'
import { getRadioScriptMarkdown } from '@/models/radio-ad/radio-script'

export const GET = async (
  _request: Request,
  { params }: RouteContext<'/historico/[id]/roteiro.md'>
) => {
  const generation = await findGenerationByParams(params)
  const script = generation && getGenerationScript(generation)
  if (!generation || !script) return new Response(null, { status: 404 })

  return new Response(getRadioScriptMarkdown(script), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="oferta-${generation.number}-roteiro.md"`,
      'Cache-Control': EDITABLE_CACHE_CONTROL
    }
  })
}
