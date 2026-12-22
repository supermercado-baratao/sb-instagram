import { expect, test } from 'vitest'

import {
  getLowContrastParts,
  getPosterPartColors,
  POSTER_WHITE,
  POSTER_YELLOW,
  toPosterPartColorOverrides
} from './part-colors'

const colors = { primary: '#1c398e', accent: '#e7000b' }

test('getPosterPartColors follows the two colors where no part was painted', () => {
  expect(
    getPosterPartColors({ colors, partColors: { labelText: '#000000' } })
  ).toEqual({
    background: colors.primary,
    highlight: colors.accent,
    highlightTitle: POSTER_YELLOW,
    highlightText: POSTER_WHITE,
    brandBox: POSTER_WHITE,
    brandText: colors.primary,
    noticeBrandText: POSTER_WHITE,
    card: POSTER_WHITE,
    cardText: colors.primary,
    label: colors.primary,
    labelText: '#000000',
    priceTag: POSTER_WHITE,
    price: colors.primary,
    priceDetails: colors.accent
  })
})

test('toPosterPartColorOverrides keeps only the parts that differ from the default', () => {
  expect(
    toPosterPartColorOverrides(
      {
        ...getPosterPartColors({ colors }),
        background: '#1C398E',
        price: '#0A0A0A'
      },
      colors
    )
  ).toEqual({ price: '#0a0a0a' })
})

test('getLowContrastParts finds text hard to read on the part it sits on', () => {
  // A light main color, the case the two colors alone couldn't handle (#107)
  const light = { primary: '#fde047', accent: '#e7000b' }
  expect(getLowContrastParts(getPosterPartColors({ colors: light }))).toEqual([
    { role: 'highlightTitle', on: ['background'] },
    { role: 'brandText', on: ['brandBox'] },
    { role: 'noticeBrandText', on: ['background'] },
    { role: 'cardText', on: ['card'] },
    { role: 'labelText', on: ['label'] },
    { role: 'price', on: ['priceTag'] }
  ])
  expect(getLowContrastParts(getPosterPartColors({ colors }))).toEqual([])
})
