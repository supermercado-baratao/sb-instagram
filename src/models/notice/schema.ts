import { z } from 'zod'

import { posterFormats } from '@/models/poster/poster'

import { NOTICE_MAX_DAYS, type NoticeContent, noticeThemes } from './notice'

const TEXT_MAX_LENGTH = 120

const noticeDaySchema = z.object({
  date: z.string().max(10),
  name: z.string().max(TEXT_MAX_LENGTH),
  open: z.boolean(),
  opensAt: z.string().max(5),
  closesAt: z.string().max(5)
})

export const noticeContentSchema = z.object({
  format: z.enum(posterFormats.map(({ id }) => id)),
  theme: z.enum(noticeThemes.map(({ id }) => id)),
  templateId: z.string().max(TEXT_MAX_LENGTH),
  title: z.string().max(TEXT_MAX_LENGTH),
  message: z.string().max(TEXT_MAX_LENGTH),
  days: z.array(noticeDaySchema).max(NOTICE_MAX_DAYS)
}) satisfies z.ZodType<NoticeContent>

// The PNG is captured from a page, so the content travels in its URL as JSON
export const parseNoticeContent = (json: string | undefined | null) => {
  if (!json) return
  try {
    return noticeContentSchema.parse(JSON.parse(json))
  } catch {
    return
  }
}
