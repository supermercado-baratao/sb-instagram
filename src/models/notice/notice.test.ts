import { describe, expect, test } from 'vitest'

import {
  createNoticeDay,
  formatNoticeDate,
  formatNoticeHours,
  formatNoticeTime,
  getInitialNotice,
  getNextNoticeDay,
  getNoticeSize,
  isSameNoticeContent
} from './notice'

describe('formatNoticeDate', () => {
  test('formats the day, the short month and the weekday', () => {
    expect(formatNoticeDate('2026-12-24')).toEqual({
      day: '24',
      month: 'DEZ',
      weekday: 'Quinta-feira'
    })
    expect(formatNoticeDate('2027-01-01')).toEqual({
      day: '1',
      month: 'JAN',
      weekday: 'Sexta-feira'
    })
  })

  test('keeps the calendar day whatever the time zone', () => {
    expect(formatNoticeDate('2026-12-31')?.day).toBe('31')
  })

  test('returns null for an empty or invalid date', () => {
    expect(formatNoticeDate('')).toBeNull()
    expect(formatNoticeDate('2026-13-01')).toBeNull()
    expect(formatNoticeDate('24/12/2026')).toBeNull()
  })
})

describe('formatNoticeTime', () => {
  test('drops the leading zero and round minutes', () => {
    expect(formatNoticeTime('08:00')).toBe('8h')
    expect(formatNoticeTime('20:00')).toBe('20h')
    expect(formatNoticeTime('00:00')).toBe('0h')
  })

  test('keeps minutes that are not round', () => {
    expect(formatNoticeTime('08:30')).toBe('8h30')
    expect(formatNoticeTime('13:05')).toBe('13h05')
  })

  test('returns empty text for a time not filled in', () => {
    expect(formatNoticeTime('')).toBe('')
  })
})

describe('formatNoticeHours', () => {
  test('joins the opening and closing times of an open day', () => {
    expect(
      formatNoticeHours({
        ...createNoticeDay(),
        opensAt: '08:00',
        closesAt: '18:30'
      })
    ).toBe('8h às 18h30')
  })

  test('says a closed day is closed, whatever its times', () => {
    expect(formatNoticeHours({ ...createNoticeDay(), open: false })).toBe(
      'Fechado'
    )
  })
})

describe('getNextNoticeDay', () => {
  test('repeats the last day on the next date, without its name', () => {
    expect(
      getNextNoticeDay({
        date: '2026-12-31',
        name: 'Véspera de Ano Novo',
        open: true,
        opensAt: '07:00',
        closesAt: '17:00'
      })
    ).toEqual({
      date: '2027-01-01',
      name: '',
      open: true,
      opensAt: '07:00',
      closesAt: '17:00'
    })
  })

  test('leaves the date empty when the last one is not filled in', () => {
    expect(getNextNoticeDay({ ...createNoticeDay(), open: false }).date).toBe(
      ''
    )
  })

  test('starts a new day when there is none', () => {
    expect(getNextNoticeDay(undefined)).toEqual(createNoticeDay())
  })
})

describe('getNoticeSize', () => {
  test('gives each format its size', () => {
    expect(getNoticeSize('feed')).toEqual({ width: 1080, height: 1350 })
    expect(getNoticeSize('story')).toEqual({ width: 1080, height: 1920 })
  })
})

describe('isSameNoticeContent', () => {
  const notice = getInitialNotice(2026)

  test('compares the texts and the days, not the objects', () => {
    expect(isSameNoticeContent(notice, structuredClone(notice))).toBe(true)
  })

  test('tells a change in a text, a day or the number of days', () => {
    expect(isSameNoticeContent(notice, { ...notice, format: 'story' })).toBe(
      false
    )
    expect(
      isSameNoticeContent(notice, {
        ...notice,
        days: notice.days.with(1, { ...notice.days[1], open: true })
      })
    ).toBe(false)
    expect(
      isSameNoticeContent(notice, { ...notice, days: notice.days.slice(1) })
    ).toBe(false)
  })
})
