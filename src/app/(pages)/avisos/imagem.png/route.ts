import type { NextRequest } from 'next/server'

import { noticeModel } from '@/models/notice/model'

export const GET = async (request: NextRequest) => {
  const png = await noticeModel.renderPng(
    request.nextUrl.searchParams.get('dados')
  )
  if (!png) return new Response('Aviso inválido', { status: 400 })

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': 'attachment; filename="aviso.png"',
      'Cache-Control': 'no-store'
    }
  })
}
