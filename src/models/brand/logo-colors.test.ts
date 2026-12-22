import { expect, test } from 'vitest'

import { suggestLogoColors } from './logo-colors'

const pixels = (...groups: [number, [number, number, number, number]][]) =>
  groups.flatMap(([count, pixel]) =>
    Array.from({ length: count }, () => pixel).flat()
  )

const NAVY: [number, number, number, number] = [28, 57, 142, 255]
const RED: [number, number, number, number] = [231, 0, 11, 255]
const WHITE: [number, number, number, number] = [255, 255, 255, 255]
const BLACK: [number, number, number, number] = [0, 0, 0, 255]
const CLEAR: [number, number, number, number] = [255, 0, 0, 0]

test('suggestLogoColors takes the darker of the two main hues as the main color', () => {
  expect(
    suggestLogoColors(pixels([30, RED], [60, NAVY], [200, WHITE]))
  ).toEqual({
    primary: '#1c398e',
    accent: '#e7000b'
  })
})

test('suggestLogoColors leaves out white, black, transparent pixels and small details', () => {
  expect(
    suggestLogoColors(
      pixels([100, NAVY], [2, RED], [300, BLACK], [300, WHITE], [500, CLEAR])
    )
  ).toEqual({ primary: '#1c398e' })
})

test('suggestLogoColors finds nothing in a logo without color', () => {
  expect(suggestLogoColors(pixels([100, BLACK], [100, WHITE]))).toBeUndefined()
})
