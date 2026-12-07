// Dates are calendar days with no time zone ("YYYY-MM-DD"), so every step runs in UTC
export const toUtcDate = (date: string) => new Date(`${date}T00:00:00Z`)

const toIsoDate = (date: Date) => date.toISOString().slice(0, 10)

export const getDate = (year: number, month: number, day: number) =>
  toIsoDate(new Date(Date.UTC(year, month - 1, day)))

export const isValidDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(toUtcDate(date).getTime())

export const addDays = (date: string, days: number) => {
  const value = toUtcDate(date)
  value.setUTCDate(value.getUTCDate() + days)
  return toIsoDate(value)
}

// The browser's own calendar day, since the store means its local date
export const toLocalIsoDate = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-')

export const getYear = (date: string) => Number(date.slice(0, 4))

// Anonymous Gregorian algorithm (Meeus/Jones/Butcher)
export const getEasterDate = (year: number) => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const bRemainder = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const index = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * bRemainder + 2 * index - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return getDate(year, month, day)
}

export const getGoodFriday = (year: number) => addDays(getEasterDate(year), -2)

export const getCarnivalDates = (year: number) => {
  const easter = getEasterDate(year)
  return {
    monday: addDays(easter, -48),
    tuesday: addDays(easter, -47),
    ashWednesday: addDays(easter, -46)
  }
}

// Lei 662/1949 and its amendments, Lei 9.093/1995 (Good Friday) and Lei 14.759/2023
// (Consciência Negra). Carnival and Corpus Christi are only optional days off, so they stay out
export const getNationalHolidays = (year: number) =>
  [
    { date: getDate(year, 1, 1), name: 'Confraternização Universal' },
    { date: getGoodFriday(year), name: 'Sexta-feira Santa' },
    { date: getDate(year, 4, 21), name: 'Tiradentes' },
    { date: getDate(year, 5, 1), name: 'Dia do Trabalho' },
    { date: getDate(year, 9, 7), name: 'Independência do Brasil' },
    { date: getDate(year, 10, 12), name: 'Nossa Senhora Aparecida' },
    { date: getDate(year, 11, 2), name: 'Finados' },
    { date: getDate(year, 11, 15), name: 'Proclamação da República' },
    { date: getDate(year, 11, 20), name: 'Consciência Negra' },
    { date: getDate(year, 12, 25), name: 'Natal' }
  ].toSorted((a, b) => a.date.localeCompare(b.date))

export const getNextNationalHoliday = (today: string) => {
  const year = getYear(today)
  const holidays = [
    ...getNationalHolidays(year),
    ...getNationalHolidays(year + 1)
  ]
  return holidays.find(({ date }) => date >= today) ?? holidays[0]
}
