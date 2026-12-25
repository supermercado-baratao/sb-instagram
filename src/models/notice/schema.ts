import { z } from 'zod'

import { posterFormats } from '@/models/poster/poster'

import {
  EMPTY_GREETING,
  GREETING_MESSAGE_MAX_LENGTH,
  NOTICE_MAX_DAYS,
  type NoticeContent,
  noticeKinds,
  noticeThemes
} from './notice'

const TEXT_MAX_LENGTH = 120

const noticeDaySchema = z.object({
  date: z.string().max(10),
  name: z.string().max(TEXT_MAX_LENGTH),
  open: z.boolean(),
  opensAt: z.string().max(5),
  closesAt: z.string().max(5)
})

const noticeGreetingSchema = z.object({
  title: z.string().max(TEXT_MAX_LENGTH),
  message: z.string().max(GREETING_MESSAGE_MAX_LENGTH),
  signature: z.string().max(TEXT_MAX_LENGTH)
})

export const noticeContentSchema = z.object({
  // A notice saved before #198 has neither, and only told the hours
  kind: z.enum(noticeKinds.map(({ id }) => id)).default('hours'),
  greeting: noticeGreetingSchema.default(EMPTY_GREETING),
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
