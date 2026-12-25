import type { PosterFormat, PosterTemplate } from '@/models/poster/poster'

import {
  addDays,
  getCarnivalDates,
  getDate,
  getEasterDate,
  getGoodFriday,
  getNextNationalHoliday,
  getYear,
  isValidDate,
  toUtcDate
} from './dates'

// The id is stored with the notice, so never rename one
export const noticeThemes = [
  { id: 'store', name: 'Cores da loja' },
  { id: 'holiday', name: 'Feriado' },
  { id: 'new-year', name: 'Ano Novo' },
  { id: 'carnival', name: 'Carnaval' },
  { id: 'easter', name: 'Páscoa' },
  { id: 'june-festival', name: 'São João' },
  { id: 'christmas', name: 'Natal' }
] as const

export type NoticeTheme = (typeof noticeThemes)[number]['id']

type SeasonalTheme = Exclude<NoticeTheme, 'store'>

export const isNoticeTheme = (value: unknown): value is NoticeTheme =>
  noticeThemes.some(({ id }) => id === value)

const themeTemplate = (
  id: SeasonalTheme,
  primary: string,
  accent: string
): PosterTemplate => ({
  id,
  name: noticeThemes.find((theme) => theme.id === id)?.name ?? id,
  colors: { primary, accent }
})

// Each seasonal theme has its own colors whatever the store's brand, all from Tailwind's palette
const SEASONAL_TEMPLATES: Record<SeasonalTheme, PosterTemplate> = {
  // green-700 and blue-800
  holiday: themeTemplate(
    'holiday',
    'oklch(52.7% 0.154 150.069)',
    'oklch(42.4% 0.199 265.638)'
  ),
  // blue-950 and amber-600
  'new-year': themeTemplate(
    'new-year',
    'oklch(28.2% 0.091 267.935)',
    'oklch(66.6% 0.179 58.318)'
  ),
  // teal-700 and orange-600
  carnival: themeTemplate(
    'carnival',
    'oklch(51.1% 0.096 186.391)',
    'oklch(64.6% 0.222 41.116)'
  ),
  // amber-900 and yellow-700
  easter: themeTemplate(
    'easter',
    'oklch(41.4% 0.112 45.904)',
    'oklch(55.4% 0.135 66.442)'
  ),
  // orange-700 and blue-700
  'june-festival': themeTemplate(
    'june-festival',
    'oklch(55.3% 0.195 38.402)',
    'oklch(48.8% 0.243 264.376)'
  ),
  // red-700 and green-700
  christmas: themeTemplate(
    'christmas',
    'oklch(50.5% 0.213 27.518)',
    'oklch(52.7% 0.154 150.069)'
  )
}

export const getNoticeTemplate = (
  theme: NoticeTheme,
  storeTemplate: PosterTemplate
) => (theme === 'store' ? storeTemplate : SEASONAL_TEMPLATES[theme])

export const NOTICE_MAX_DAYS = 6

export type NoticeDay = {
  date: string
  name: string
  open: boolean
  opensAt: string
  closesAt: string
}

// Stored with the notice, so never rename one: `hours` tells how the store works on the days
// below, `greeting` is a short text with no days (#198)
export const noticeKinds = [
  { id: 'hours', name: 'Funcionamento' },
  { id: 'greeting', name: 'Mensagem' }
] as const

export type NoticeKind = (typeof noticeKinds)[number]['id']

export const isNoticeKind = (value: unknown): value is NoticeKind =>
  noticeKinds.some(({ id }) => id === value)

export type NoticeGreeting = {
  title: string
  message: string
  signature: string
}

// Blank until the store first picks the greeting, which then fills it in
export const EMPTY_GREETING: NoticeGreeting = {
  title: '',
  message: '',
  signature: ''
}

export const GREETING_MESSAGE_MAX_LENGTH = 300

// Both kinds are kept whichever one is shown, so writing a greeting never loses the hours
export type NoticeContent = {
  kind: NoticeKind
  greeting: NoticeGreeting
  format: PosterFormat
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

type NoticePreset = Pick<NoticeContent, 'title' | 'message' | 'days'>

const greetingPresets: Record<
  NoticeTheme,
  Pick<NoticeGreeting, 'title' | 'message'>
> = {
  store: {
    title: 'Muito obrigado!',
    message:
      'É uma alegria receber você e a sua família todos os dias. Conte sempre com a gente!'
  },
  holiday: {
    title: 'Bom feriado!',
    message:
      'Aproveite o descanso ao lado de quem você gosta. Obrigado por estar com a gente!'
  },
  'new-year': {
    title: 'Feliz Ano Novo!',
    message:
      'Que o novo ano traga saúde, paz e mesa farta para a sua família. Obrigado por mais um ano juntos!'
  },
  carnival: {
    title: 'Bom Carnaval!',
    message:
      'Muita alegria, cuidado e diversão para você e a sua família. Aproveite a festa!'
  },
  easter: {
    title: 'Feliz Páscoa!',
    message:
      'Que a sua casa se encha de esperança, união e mesa farta. Obrigado por estar com a gente!'
  },
  'june-festival': {
    title: 'Bom São João!',
    message:
      'Que não falte forró, comida boa e gente querida em volta da fogueira. Aproveite a festa!'
  },
  christmas: {
    title: 'Feliz Natal!',
    // Names the store itself, see getGreetingPreset
    message:
      'desejamos um Feliz Natal a todos os nossos *colaboradores, clientes e amigos*.\n\nQue a paz, a união e a esperança desta data cheguem a cada lar e a todos os povos do mundo!'
  }
}

// "do Supermercado", "da Mercearia": a guess the store may correct in the text
const getArticle = (brandName: string) =>
  /^\S*a(?:\s|$)/i.test(brandName.trim()) ? 'da' : 'do'

const getGreetingPreset = (
  theme: NoticeTheme,
  brandName: string
): NoticeGreeting => {
  const { title, message } = greetingPresets[theme]
  return theme === 'christmas'
    ? {
        title,
        message: `Nós, da equipe ${getArticle(brandName)} *${brandName}*, ${message}`,
        signature: ''
      }
    : { title, message, signature: `Equipe ${brandName}` }
}

const openDay = (
  date: string,
  name: string,
  opensAt: string,
  closesAt: string
): NoticeDay => ({ ...createNoticeDay(date), name, opensAt, closesAt })

const closedDay = (date: string, name: string): NoticeDay => ({
  ...createNoticeDay(date),
  name,
  open: false
})

type YearTheme = Exclude<SeasonalTheme, 'holiday'>

const yearPresets: Record<YearTheme, (year: number) => NoticePreset> = {
  'new-year': (year) => ({
    title: 'Funcionamento no Ano Novo',
    message: 'Feliz Ano Novo!',
    days: [
      openDay(getDate(year, 12, 31), 'Véspera de Ano Novo', '08:00', '18:00'),
      closedDay(getDate(year + 1, 1, 1), 'Ano Novo')
    ]
  }),
  carnival: (year) => {
    const { monday, tuesday, ashWednesday } = getCarnivalDates(year)
    return {
      title: 'Funcionamento no Carnaval',
      message: 'Bom Carnaval!',
      days: [
        openDay(monday, 'Carnaval', '08:00', '20:00'),
        openDay(tuesday, 'Carnaval', '08:00', '20:00'),
        openDay(ashWednesday, 'Quarta de Cinzas', '12:00', '20:00')
      ]
    }
  },
  easter: (year) => ({
    title: 'Funcionamento na Páscoa',
    message: 'Feliz Páscoa!',
    days: [
      openDay(getGoodFriday(year), 'Sexta-feira Santa', '08:00', '13:00'),
      closedDay(getEasterDate(year), 'Páscoa')
    ]
  }),
  'june-festival': (year) => ({
    title: 'Funcionamento no São João',
    message: 'Bom São João!',
    days: [
      openDay(getDate(year, 6, 23), 'Véspera de São João', '08:00', '18:00'),
      closedDay(getDate(year, 6, 24), 'São João')
    ]
  }),
  christmas: (year) => ({
    title: 'Funcionamento no Natal',
    message: 'Boas festas!',
    days: [
      openDay(getDate(year, 12, 24), 'Véspera de Natal', '08:00', '18:00'),
      closedDay(getDate(year, 12, 25), 'Natal')
    ]
  })
}

// The next occurrence whose last day hasn't passed, so on January 1st New Year is still today's
const getNextYearPreset = (theme: YearTheme, today: string) => {
  const year = getYear(today)
  const presets = [year - 1, year, year + 1].map((year) =>
    yearPresets[theme](year)
  )
  return (
    presets.find(({ days }) => (days.at(-1)?.date ?? '') >= today) ?? presets[2]
  )
}

export const getNoticePreset = (
  theme: NoticeTheme,
  today: string
): NoticePreset | undefined => {
  if (theme === 'store') return
  if (theme === 'holiday') {
    const { date, name } = getNextNationalHoliday(today)
    return {
      title: 'Funcionamento no feriado',
      message: 'Bom feriado!',
      days: [openDay(date, name, '08:00', '13:00')]
    }
  }
  return getNextYearPreset(theme, today)
}

// A new instance opens on the next seasonal date. The generic holiday stays out, since its
// next date is often one a seasonal theme already covers
export const getInitialNotice = (today: string): NoticeContent => {
  const themes = Object.keys(yearPresets) as YearTheme[]
  const presets = themes.map((theme) => ({
    theme,
    preset: getNextYearPreset(theme, today)
  }))
  const [next] = presets.toSorted((a, b) =>
    a.preset.days[0].date.localeCompare(b.preset.days[0].date)
  )
  return {
    kind: 'hours',
    greeting: EMPTY_GREETING,
    format: 'feed',
    theme: next.theme,
    templateId: '',
    ...next.preset
  }
}

const isSameDay = (a: NoticeDay, b: NoticeDay) =>
  a.date === b.date &&
  a.name === b.name &&
  a.open === b.open &&
  a.opensAt === b.opensAt &&
  a.closesAt === b.closesAt

const isSamePreset = (a: NoticePreset, b: NoticePreset) =>
  a.title === b.title &&
  a.message === b.message &&
  a.days.length === b.days.length &&
  a.days.every((day, index) => isSameDay(day, b.days[index]))

export const isSameNoticeContent = (a: NoticeContent, b: NoticeContent) =>
  a.kind === b.kind &&
  a.greeting.title === b.greeting.title &&
  a.greeting.message === b.greeting.message &&
  a.greeting.signature === b.greeting.signature &&
  a.format === b.format &&
  a.theme === b.theme &&
  a.templateId === b.templateId &&
  isSamePreset(a, b)

// Untouched means the texts and days a theme fills in, so choosing another theme may replace
// them without losing anything the store wrote (#141)
export const isNoticePreset = (content: NoticeContent, today: string) =>
  noticeThemes.some(({ id }) => {
    const preset = getNoticePreset(id, today)
    return preset !== undefined && isSamePreset(content, preset)
  })

// The signature is the store's, not the theme's, so one it changed stays and keeps the text a
// preset
const applyGreetingTheme = (
  greeting: NoticeGreeting,
  theme: NoticeTheme,
  brandName: string
): NoticeGreeting => {
  const current = noticeThemes
    .map(({ id }) => getGreetingPreset(id, brandName))
    .find(
      ({ title, message }) =>
        title === greeting.title && message === greeting.message
    )
  if (theme === 'store' || !current) return greeting
  const next = getGreetingPreset(theme, brandName)
  return greeting.signature === current.signature
    ? next
    : { ...next, signature: greeting.signature }
}

export const applyNoticeTheme = (
  content: NoticeContent,
  theme: NoticeTheme,
  today: string,
  brandName: string
): NoticeContent => {
  const preset = getNoticePreset(theme, today)
  return {
    ...content,
    theme,
    ...(preset && isNoticePreset(content, today) && preset),
    greeting: applyGreetingTheme(content.greeting, theme, brandName)
  }
}

export const applyNoticeKind = (
  content: NoticeContent,
  kind: NoticeKind,
  brandName: string
): NoticeContent => {
  const { title, message, signature } = content.greeting
  const blank = [title, message, signature].every((text) => !text.trim())
  return kind === 'greeting' && blank
    ? {
        ...content,
        kind,
        greeting: getGreetingPreset(content.theme, brandName)
      }
    : { ...content, kind }
}

// A new day repeats the last one's hours on the next date, as holidays come in a row
export const getNextNoticeDay = (last: NoticeDay | undefined): NoticeDay => {
  if (!last) return createNoticeDay()
  if (!isValidDate(last.date)) return { ...last, name: '', date: '' }
  return { ...last, name: '', date: addDays(last.date, 1) }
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
