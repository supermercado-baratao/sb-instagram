import 'server-only'

import type { Database } from '@/infra/database/relations'
import { renderPosterPng } from '@/infra/poster-renderer'
import { getPosterFormatSize } from '@/models/poster/poster'
import { saveVersionModel } from '@/models/save-version/model'
import type { SaveVersion } from '@/models/save-version/save-version'
import { noticeRepo } from '@/repositories/notice-repo'

import type { NoticeContent } from './notice'
import { noticeContentSchema, parseNoticeContent } from './schema'

// A notice the schema no longer reads opens as a new one instead of breaking the page
const findCurrent = (database: Database): NoticeContent | undefined => {
  const row = noticeRepo.findCurrent(database)
  return row ? noticeContentSchema.safeParse(row.content).data : undefined
}

const findVersion = (database: Database): SaveVersion =>
  saveVersionModel.toVersion(noticeRepo.findCurrent(database)?.updatedAt)

// Refuses a save made from a notice another save already replaced (#169)
const save = (
  database: Database,
  input: unknown,
  version: unknown
): { content: NoticeContent; version: SaveVersion } => {
  const content = noticeContentSchema.parse(input)
  return database.transaction((transaction) => {
    const savedAt = noticeRepo.findCurrent(transaction)?.updatedAt
    saveVersionModel.check(savedAt, version)
    const updatedAt = saveVersionModel.next(savedAt)
    noticeRepo.write(transaction, content, updatedAt)
    return { content, version: updatedAt.getTime() }
  })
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
  findVersion,
  save,
  renderPng
}
