import { toActionError } from '@/entry/action'
import { database } from '@/infra/database/client'
import { signModel } from '@/models/sign/model'

// Opened in a new tab, so an error is plain text the store reads there
export const GET = async () => {
  try {
    const pdf = await signModel.renderPdf(database)
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        // Inline, so the browser opens its PDF viewer, which prints it
        'Content-Disposition': 'inline; filename="placas.pdf"',
        // The list changes under the same URL
        'Cache-Control': 'no-store'
      }
    })
  } catch (error) {
    const { error: actionError, expected } = toActionError(error, {
      fallback: 'Não foi possível gerar as placas. Tente de novo.'
    })
    return new Response(actionError.message, {
      status: expected ? 409 : 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    })
  }
}
