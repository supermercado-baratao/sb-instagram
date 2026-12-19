import { describe, expect, test } from 'vitest'

import { parseByteRange } from './byte-range'

describe('parseByteRange', () => {
  test.each([
    ['bytes=0-', { start: 0, end: 99 }],
    ['bytes=10-19', { start: 10, end: 19 }],
    ['bytes=90-500', { start: 90, end: 99 }],
    ['bytes=-20', { start: 80, end: 99 }]
  ])('reads %s', (header, range) => {
    expect(parseByteRange(header, 100)).toEqual(range)
  })

  test.each([null, 'bytes=-', 'bytes=100-', 'bytes=0-1,5-6', 'bytes=-0'])(
    'answers the whole file for %s',
    (header) => {
      expect(parseByteRange(header, 100)).toBeUndefined()
    }
  )
})
