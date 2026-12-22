import { expect, test } from 'vitest'

import {
  getContrastRatio,
  getLowContrastRoles,
  getSignColors,
  getSignTemplateColors,
  toSignColorOverrides
} from './colors'

const template = {
  id: 'principal',
  name: 'Principal',
  colors: { primary: '#1c398e', accent: '#e7000b' }
}

test('getSignColors follows the template and the printed signs, with the store’s changes over them', () => {
  expect(getSignColors(template, { price: '#000000' })).toEqual({
    name: '#1c398e',
    brand: '#e7000b',
    banner: '#e7000b',
    bannerText: '#ffffff',
    promotionName: '#404040',
    price: '#000000',
    priceDetails: '#00a63e'
  })
})

test('getSignTemplateColors takes the first template for one removed since', () => {
  const other = {
    ...template,
    id: 'acougue',
    colors: { primary: '#7f1d1d', accent: '#facc15' }
  }

  expect(
    getSignTemplateColors(
      [template, other],
      { principal: { name: '#111111' } },
      'removido'
    ).name
  ).toBe('#111111')
  expect(getSignTemplateColors([template, other], {}, 'acougue').brand).toBe(
    '#facc15'
  )
})

test('toSignColorOverrides keeps only what differs from the defaults', () => {
  expect(
    toSignColorOverrides(
      {
        ...getSignColors(template, undefined),
        name: '#1C398E',
        price: '#000000'
      },
      template
    )
  ).toEqual({ price: '#000000' })
})

test('getContrastRatio follows WCAG 2', () => {
  expect(getContrastRatio('#ffffff', '#000000')).toBeCloseTo(21)
  expect(getContrastRatio('#ffffff', '#ffffff')).toBe(1)
  expect(getContrastRatio('white', '#000000')).toBeUndefined()
})

test('getLowContrastRoles finds text that is hard to read on the paper or the banner', () => {
  expect(
    getLowContrastRoles(
      getSignColors(template, { brand: '#fde047', bannerText: '#f87171' })
    )
  ).toEqual(['brand', 'bannerText'])
})
