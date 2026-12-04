import 'server-only'

import type { Database } from '@/infra/database/relations'
import { renderPosterPng } from '@/infra/poster-renderer'
import { getPosterFormatSize } from '@/models/poster/poster'
import { noticeRepo } from '@/repositories/notice-repo'

import type { NoticeContent } from './notice'
import { noticeContentSchema, parseNoticeContent } from './schema'

// A notice the schema no longer reads opens as a new one instead of breaking the page
const findCurrent = (database: Database): NoticeContent | undefined => {
  const row = noticeRepo.findCurrent(database)
  return row ? noticeContentSchema.safeParse(row.content).data : undefined
}

const save = (database: Database, input: unknown): NoticeContent => {
  const content = noticeContentSchema.parse(input)
  noticeRepo.write(database, content)
  return content
}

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
  findCurrent,
  save,
  renderPng
}
