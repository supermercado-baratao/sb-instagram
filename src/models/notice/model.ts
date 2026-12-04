import 'server-only'

import { renderPosterPng } from '@/infra/poster-renderer'

import { getNoticeSize } from './notice'
import { parseNoticeContent } from './schema'

const renderPng = async (json: string | null) => {
  const content = parseNoticeContent(json)
  if (!content) return
  const parameters = new URLSearchParams({ dados: JSON.stringify(content) })
  return renderPosterPng(
    `/avisos/render?${parameters}`,
    getNoticeSize(content.format)
  )
}

export const noticeModel = {
  renderPng
}
