import type { PosterTemplate } from '@/models/poster/poster'

export const noticeFormats = [
  { id: 'feed', name: 'Feed (4:5)', size: { width: 1080, height: 1350 } },
  // Stories and Reels covers fill the phone screen at 9:16
  { id: 'story', name: 'Stories (9:16)', size: { width: 1080, height: 1920 } }
] as const

export type NoticeFormat = (typeof noticeFormats)[number]['id']

export const isNoticeFormat = (value: unknown): value is NoticeFormat =>
  noticeFormats.some(({ id }) => id === value)

export const getNoticeSize = (format: NoticeFormat) =>
  noticeFormats.find(({ id }) => id === format)?.size ?? noticeFormats[0].size

export const noticeThemes = [
  { id: 'store', name: 'Cores da loja' },
  { id: 'christmas', name: 'Natal' }
] as const

export type NoticeTheme = (typeof noticeThemes)[number]['id']

export const isNoticeTheme = (value: unknown): value is NoticeTheme =>
  noticeThemes.some(({ id }) => id === value)

// Tailwind's red-700 and green-700, the theme's own colors whatever the store's brand
export const CHRISTMAS_TEMPLATE: PosterTemplate = {
  id: 'natal',
  name: 'Natal',
  colors: {
    primary: 'oklch(50.5% 0.213 27.518)',
    accent: 'oklch(52.7% 0.154 150.069)'
  }
}

export const NOTICE_MAX_DAYS = 6

export type NoticeDay = {
  date: string
  name: string
  open: boolean
  opensAt: string
  closesAt: string
}

export type NoticeContent = {
  format: NoticeFormat
  theme: NoticeTheme
  templateId: string
  title: string
  message: string
  days: NoticeDay[]
}

export const createNoticeDay = (date = ''): NoticeDay => ({
  date,
  name: '',
  open: true,
  opensAt: '08:00',
  closesAt: '20:00'
})

export const getInitialNotice = (year: number): NoticeContent => ({
  format: 'feed',
  theme: 'christmas',
  templateId: '',
  title: 'Funcionamento no Natal',
  message: 'Boas festas!',
  days: [
    {
      ...createNoticeDay(`${year}-12-24`),
      name: 'Véspera de Natal',
      closesAt: '18:00'
    },
    { ...createNoticeDay(`${year}-12-25`), name: 'Natal', open: false }
  ]
})

const isSameDay = (a: NoticeDay, b: NoticeDay) =>
  a.date === b.date &&
  a.name === b.name &&
  a.open === b.open &&
  a.opensAt === b.opensAt &&
  a.closesAt === b.closesAt

export const isSameNoticeContent = (a: NoticeContent, b: NoticeContent) =>
  a.format === b.format &&
  a.theme === b.theme &&
  a.templateId === b.templateId &&
  a.title === b.title &&
  a.message === b.message &&
  a.days.length === b.days.length &&
  a.days.every((day, index) => isSameDay(day, b.days[index]))

const toUtcDate = (date: string) => new Date(`${date}T00:00:00Z`)

const isValidDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(toUtcDate(date).getTime())

// A new day repeats the last one's hours on the next date, as holidays come in a row
export const getNextNoticeDay = (last: NoticeDay | undefined): NoticeDay => {
  if (!last) return createNoticeDay()
  if (!isValidDate(last.date)) return { ...last, name: '', date: '' }
  const next = toUtcDate(last.date)
  next.setUTCDate(next.getUTCDate() + 1)
  return { ...last, name: '', date: next.toISOString().slice(0, 10) }
}

const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)

// The date is a calendar day with no time zone, so it's read and formatted in UTC
export const formatNoticeDate = (date: string) => {
  if (!isValidDate(date)) return null
  const value = toUtcDate(date)
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' }).format(
      value
    )
  return {
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }).replace('.', '').toUpperCase(),
    weekday: capitalize(part({ weekday: 'long' }))
  }
}

// "08:00" → "8h", "08:30" → "8h30", as stores write opening hours
export const formatNoticeTime = (time: string) => {
  const match = /^(\d{2}):(\d{2})$/.exec(time)
  if (!match) return ''
  const hours = Number(match[1])
  return match[2] === '00' ? `${hours}h` : `${hours}h${match[2]}`
}

export const formatNoticeHours = ({ open, opensAt, closesAt }: NoticeDay) =>
  open
    ? `${formatNoticeTime(opensAt)} às ${formatNoticeTime(closesAt)}`
    : 'Fechado'
