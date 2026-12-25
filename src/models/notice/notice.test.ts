import { describe, expect, test } from 'vitest'

import {
  applyNoticeKind,
  applyNoticeTheme,
  createNoticeDay,
  formatNoticeDate,
  formatNoticeHours,
  formatNoticeTime,
  getInitialNotice,
  getNextNoticeDay,
  getNoticePreset,
  isNoticePreset,
  isSameNoticeContent,
  type NoticeContent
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

describe('isSameNoticeContent', () => {
  const notice = getInitialNotice('2026-12-01')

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

describe('getNoticePreset', () => {
  test('fills the dates of the next occurrence', () => {
    expect(
      getNoticePreset('carnival', '2026-12-05')?.days.map(({ date }) => date)
    ).toEqual(['2027-02-08', '2027-02-09', '2027-02-10'])
    expect(
      getNoticePreset('easter', '2026-03-01')?.days.map(({ date }) => date)
    ).toEqual(['2026-04-03', '2026-04-05'])
    expect(
      getNoticePreset('june-festival', '2026-06-24')?.days.map(
        ({ date }) => date
      )
    ).toEqual(['2026-06-23', '2026-06-24'])
  })

  test('keeps New Year until its last day, across the turn of the year', () => {
    const dates = ['2026-12-05', '2027-01-01'].map((today) =>
      getNoticePreset('new-year', today)?.days.map(({ date }) => date)
    )
    expect(dates).toEqual([
      ['2026-12-31', '2027-01-01'],
      ['2026-12-31', '2027-01-01']
    ])
    expect(getNoticePreset('new-year', '2027-01-02')?.days[0].date).toBe(
      '2027-12-31'
    )
  })

  test('names the next national holiday', () => {
    expect(getNoticePreset('holiday', '2026-11-03')?.days).toEqual([
      {
        date: '2026-11-15',
        name: 'Proclamação da República',
        open: true,
        opensAt: '08:00',
        closesAt: '13:00'
      }
    ])
  })

  test('fills nothing for the store colors', () => {
    expect(getNoticePreset('store', '2026-12-05')).toBeUndefined()
  })
})

describe('getInitialNotice', () => {
  test('opens on the next seasonal date', () => {
    expect(getInitialNotice('2026-12-05').theme).toBe('christmas')
    expect(getInitialNotice('2026-12-26').theme).toBe('new-year')
    expect(getInitialNotice('2027-01-02').theme).toBe('carnival')
    expect(getInitialNotice('2027-06-01').theme).toBe('june-festival')
  })
})

describe('applyNoticeTheme', () => {
  const today = '2026-12-05'
  const notice = getInitialNotice(today)

  test('fills an untouched notice with the chosen theme', () => {
    const changed = applyNoticeTheme(notice, 'new-year', today, 'Mercado Teste')
    expect(changed.theme).toBe('new-year')
    expect(changed.title).toBe('Funcionamento no Ano Novo')
    expect(changed.days.map(({ date }) => date)).toEqual([
      '2026-12-31',
      '2027-01-01'
    ])
  })

  test('keeps the format and the store template', () => {
    const story: NoticeContent = {
      ...notice,
      format: 'story',
      templateId: 'principal'
    }
    expect(
      applyNoticeTheme(story, 'carnival', today, 'Mercado Teste')
    ).toMatchObject({
      format: 'story',
      templateId: 'principal'
    })
  })

  test('changes only the look of a notice the store edited', () => {
    const edited = { ...notice, title: 'Horário de fim de ano' }
    expect(
      applyNoticeTheme(edited, 'new-year', today, 'Mercado Teste')
    ).toEqual({
      ...edited,
      theme: 'new-year'
    })
  })

  test('changes only the look when the store colors are chosen', () => {
    expect(applyNoticeTheme(notice, 'store', today, 'Mercado Teste')).toEqual({
      ...notice,
      theme: 'store'
    })
  })

  test('fills again after passing through the store colors', () => {
    const store = applyNoticeTheme(notice, 'store', today, 'Mercado Teste')
    expect(
      applyNoticeTheme(store, 'easter', today, 'Mercado Teste').title
    ).toBe('Funcionamento na Páscoa')
  })
})

describe('isNoticePreset', () => {
  test('tells an edited day', () => {
    const notice = getInitialNotice('2026-12-05')
    expect(isNoticePreset(notice, '2026-12-05')).toBe(true)
    expect(
      isNoticePreset(
        {
          ...notice,
          days: notice.days.with(0, { ...notice.days[0], closesAt: '17:00' })
        },
        '2026-12-05'
      )
    ).toBe(false)
  })

  test('treats a notice from a past year as edited', () => {
    expect(isNoticePreset(getInitialNotice('2025-12-05'), '2026-12-05')).toBe(
      false
    )
  })
})

describe('greeting', () => {
  const today = '2026-12-01'
  const hours = getInitialNotice(today)
  const greeting = applyNoticeKind(hours, 'greeting', 'Mercado Teste')

  test('fills a blank greeting with the text of the theme and keeps the hours', () => {
    expect(greeting.greeting.title).toBe('Feliz Natal!')
    expect(greeting.greeting.message).toContain(
      'Nós, da equipe do *Mercado Teste*, desejamos'
    )
    expect(greeting.greeting.signature).toBe('')
    expect(greeting.days).toEqual(hours.days)
    expect(isSameNoticeContent(hours, greeting)).toBe(false)
  })

  test('keeps what the store wrote when the kind goes back and forth', () => {
    const written = {
      ...greeting,
      greeting: { ...greeting.greeting, message: 'Boas festas a todos' }
    }
    const back = applyNoticeKind(written, 'hours', 'Mercado Teste')
    expect(applyNoticeKind(back, 'greeting', 'Mercado Teste')).toEqual(written)
  })

  test('agrees with the gender of the store name', () => {
    expect(
      applyNoticeKind(hours, 'greeting', 'Mercearia Teste').greeting.message
    ).toContain('da equipe da *Mercearia Teste*')
  })

  test('signs the themes whose text does not name the store', () => {
    const easter = applyNoticeTheme(greeting, 'easter', today, 'Mercado Teste')
    expect(easter.greeting.signature).toBe('Equipe Mercado Teste')
    expect(
      applyNoticeTheme(easter, 'christmas', today, 'Mercado Teste').greeting
    ).toEqual(greeting.greeting)
  })

  test('follows the theme until its text changes, whatever the signature', () => {
    const signed = {
      ...greeting,
      greeting: { ...greeting.greeting, signature: 'Família Teste' }
    }
    expect(
      applyNoticeTheme(signed, 'easter', today, 'Mercado Teste').greeting
    ).toMatchObject({
      title: 'Feliz Páscoa!',
      signature: 'Família Teste'
    })

    const written = {
      ...greeting,
      greeting: { ...greeting.greeting, title: 'Boas festas!' }
    }
    expect(
      applyNoticeTheme(written, 'easter', today, 'Mercado Teste').greeting
    ).toEqual(written.greeting)
  })

  test('only changes the look for the store colors', () => {
    expect(
      applyNoticeTheme(greeting, 'store', today, 'Mercado Teste').greeting
    ).toEqual(greeting.greeting)
  })

  test('stays blank while the store never picked it', () => {
    expect(
      applyNoticeTheme(hours, 'easter', today, 'Mercado Teste').greeting
    ).toEqual(hours.greeting)
  })

  test('tells a change in any of its texts', () => {
    for (const field of ['title', 'message', 'signature'] as const) {
      expect(
        isSameNoticeContent(greeting, {
          ...greeting,
          greeting: { ...greeting.greeting, [field]: 'Outro' }
        })
      ).toBe(false)
    }
  })
})
