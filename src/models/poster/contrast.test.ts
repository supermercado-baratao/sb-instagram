import { expect, test } from 'vitest'

import { getContrastRatio } from './contrast'

test('getContrastRatio follows WCAG 2', () => {
  expect(getContrastRatio('#ffffff', '#000000')).toBeCloseTo(21)
  expect(getContrastRatio('#ffffff', '#ffffff')).toBe(1)
  expect(getContrastRatio('white', '#000000')).toBeUndefined()
})
