import { describe, expect, test } from 'vitest'

import { getInitialNotice } from './notice'
import { parseNoticeContent } from './schema'

const notice = { ...getInitialNotice('2026-12-01'), templateId: 'padrao' }

describe('parseNoticeContent', () => {
  test('reads a notice sent as JSON', () => {
    expect(parseNoticeContent(JSON.stringify(notice))).toEqual(notice)
  })

  test('reads a notice saved before the greeting as one of hours (#198)', () => {
    const { kind, greeting, ...old } = notice
    expect(parseNoticeContent(JSON.stringify(old))).toEqual({
      ...old,
      kind,
      greeting
    })
  })

  test('ignores a missing or malformed value', () => {
    expect(parseNoticeContent(null)).toBeUndefined()
    expect(parseNoticeContent('')).toBeUndefined()
    expect(parseNoticeContent('{')).toBeUndefined()
  })

  test('refuses an unknown format or theme', () => {
    expect(
      parseNoticeContent(JSON.stringify({ ...notice, format: 'square' }))
    ).toBeUndefined()
    expect(
      parseNoticeContent(JSON.stringify({ ...notice, theme: 'halloween' }))
    ).toBeUndefined()
  })

  test('refuses more days than an art holds', () => {
    const days = Array.from({ length: 7 }, () => notice.days[0])
    expect(
      parseNoticeContent(JSON.stringify({ ...notice, days }))
    ).toBeUndefined()
  })
})
