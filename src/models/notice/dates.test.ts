import { describe, expect, test } from 'vitest'

import {
  getCarnivalDates,
  getEasterDate,
  getGoodFriday,
  getNationalHolidays,
  getNextNationalHoliday,
  toLocalIsoDate
} from './dates'

describe('getEasterDate', () => {
  test.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    [2029, '2029-04-01'],
    [2030, '2030-04-21'],
    [2038, '2038-04-25']
  ])('finds Easter Sunday of %i', (year, date) => {
    expect(getEasterDate(year)).toBe(date)
  })
})

describe('getCarnivalDates', () => {
  test('counts Carnival from Easter', () => {
    expect(getCarnivalDates(2026)).toEqual({
      monday: '2026-02-16',
      tuesday: '2026-02-17',
      ashWednesday: '2026-02-18'
    })
    expect(getCarnivalDates(2027)).toEqual({
      monday: '2027-02-08',
      tuesday: '2027-02-09',
      ashWednesday: '2027-02-10'
    })
  })

  test('crosses into March in a late year', () => {
    expect(getCarnivalDates(2038).tuesday).toBe('2038-03-09')
  })
})

describe('getGoodFriday', () => {
  test('falls two days before Easter, across months', () => {
    expect(getGoodFriday(2026)).toBe('2026-04-03')
    expect(getGoodFriday(2029)).toBe('2029-03-30')
  })
})

describe('getNationalHolidays', () => {
  test('lists the holidays of the year in order', () => {
    expect(getNationalHolidays(2026).map(({ date }) => date)).toEqual([
      '2026-01-01',
      '2026-04-03',
      '2026-04-21',
      '2026-05-01',
      '2026-09-07',
      '2026-10-12',
      '2026-11-02',
      '2026-11-15',
      '2026-11-20',
      '2026-12-25'
    ])
  })

  test('keeps Good Friday in order when it falls in March', () => {
    expect(getNationalHolidays(2029)[1]).toEqual({
      date: '2029-03-30',
      name: 'Sexta-feira Santa'
    })
  })
})

describe('getNextNationalHoliday', () => {
  test('takes the holiday of the day itself', () => {
    expect(getNextNationalHoliday('2026-09-07').name).toBe(
      'Independência do Brasil'
    )
  })

  test('takes the next one', () => {
    expect(getNextNationalHoliday('2026-09-08')).toEqual({
      date: '2026-10-12',
      name: 'Nossa Senhora Aparecida'
    })
  })

  test('goes into the next year after Christmas', () => {
    expect(getNextNationalHoliday('2026-12-26')).toEqual({
      date: '2027-01-01',
      name: 'Confraternização Universal'
    })
  })
})

describe('toLocalIsoDate', () => {
  test('takes the local calendar day', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
