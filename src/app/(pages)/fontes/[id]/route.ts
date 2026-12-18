import { database } from '@/infra/database/client'
import { fontModel } from '@/models/font/model'

export const GET = async (
  _request: Request,
  { params }: RouteContext<'/fontes/[id]'>
) => {
  const { id } = await params
  const font = await fontModel.readFile(database, id)
  if (!font) return new Response(null, { status: 404 })

  return new Response(new Uint8Array(font.file), {
    headers: {
      'Content-Type': font.contentType,
      // A font is never replaced, only removed, and a new upload takes a new random id
      'Cache-Control': 'private, max-age=31536000, immutable'
    }
  })
}
