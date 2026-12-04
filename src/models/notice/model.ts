import 'server-only'

import { renderPosterPng } from '@/infra/poster-renderer'
import { getPosterFormatSize } from '@/models/poster/poster'

import { parseNoticeContent } from './schema'

const renderPng = async (json: string | null) => {
  const content = parseNoticeContent(json)
  if (!content) return
  const parameters = new URLSearchParams({ dados: JSON.stringify(content) })
  return renderPosterPng(
    `/avisos/render?${parameters}`,
    getPosterFormatSize(content.format)
  )
}

export const noticeModel = {
  renderPng
}
