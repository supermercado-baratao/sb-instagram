import { describe, expect, test } from 'vitest'

import { getNextVersion, isStaleVersion } from './save-version'

describe('isStaleVersion', () => {
  test('is stale when another save came after the one the form opened', () => {
    expect(isStaleVersion(2000, 1000)).toBe(true)
    expect(isStaleVersion(1000, null)).toBe(true)
  })

  test('is current when the versions match', () => {
    expect(isStaleVersion(1000, 1000)).toBe(false)
    expect(isStaleVersion(null, null)).toBe(false)
  })

  test('is current when the record is gone, since nothing would be overwritten', () => {
    expect(isStaleVersion(null, 1000)).toBe(false)
  })
})

describe('getNextVersion', () => {
  test('is the current time', () => {
    expect(getNextVersion(1000, 5000)).toBe(5000)
    expect(getNextVersion(null, 5000)).toBe(5000)
  })

  test('moves past the saved version within the same millisecond or with the clock set back', () => {
    expect(getNextVersion(5000, 5000)).toBe(5001)
    expect(getNextVersion(9000, 5000)).toBe(9001)
  })
})
