import { describe, expect, test } from 'vitest'

import { createOfferPage, type OfferPage } from '@/models/offer/offer'
import type { PosterLayout } from '@/models/poster/poster'
import type { Product } from '@/models/product/product'

import {
  applySignChanges,
  createOfferSigns,
  createSign,
  findSignWithoutPrice,
  getCommonValue,
  getOfferSignItems,
  getSignSheets,
  groupSignsBySize,
  isSameSignList,
  type SignItem
} from './sign-list'

const product = (id: string): Product => ({
  id,
  description: `Produto ${id}`,
  unit: null,
  voiceText: null,
  signName: null,
  signBrand: null,
  signUnit: null,
  photo: null,
  codes: [id]
})

const sign = (id: string, changes: Partial<SignItem> = {}): SignItem => ({
  ...createSign(product(id)),
  priceInCents: 990,
  ...changes
})

describe('getSignSheets', () => {
  test('groups the copies by size, in the order of the sizes, and fills each sheet', () => {
    const sheets = getSignSheets([
      sign('a', { size: 'paisagem-4', copies: 3 }),
      sign('b', { size: 'faixa', copies: 5 }),
      sign('c', { size: 'paisagem-4', copies: 2 }),
      sign('d', { size: 'retrato-1' })
    ])

    expect(
      sheets.map(({ size, signs }) => [
        size,
        signs.map(({ product }) => product.id).join('')
      ])
    ).toEqual([
      ['paisagem-4', 'aaac'],
      ['paisagem-4', 'c'],
      ['faixa', 'bbbb'],
      ['faixa', 'b'],
      ['retrato-1', 'd']
    ])
  })

  test('has no sheet for an empty list', () => {
    expect(getSignSheets([])).toEqual([])
  })
})

test('createSign repeats the last sign’s look, with one copy and no price', () => {
  const previous = sign('a', {
    style: 'promotion',
    banner: 'OFERTA',
    size: 'faixa',
    copies: 4
  })

  expect(createSign(product('b'), previous)).toEqual({
    product: product('b'),
    priceInCents: 0,
    style: 'promotion',
    banner: 'OFERTA',
    size: 'faixa',
    copies: 1
  })
  expect(createSign(product('b'))).toMatchObject({
    style: 'regular',
    size: 'paisagem-4'
  })
})

test('findSignWithoutPrice finds the first sign with no price', () => {
  expect(findSignWithoutPrice([sign('a'), sign('b')])).toBe(-1)
  expect(
    findSignWithoutPrice([sign('a'), sign('b', { priceInCents: 0 })])
  ).toBe(1)
})

test('isSameSignList compares the products by id only', () => {
  const list = { templateId: 'principal', signs: [sign('a')] }
  const fixed = {
    ...list,
    signs: [
      { ...list.signs[0], product: { ...product('a'), signBrand: 'Tio' } }
    ]
  }

  expect(isSameSignList(list, fixed)).toBe(true)
  expect(
    isSameSignList(list, { ...list, signs: [sign('a', { copies: 2 })] })
  ).toBe(false)
})

const page = (
  layout: PosterLayout,
  slots: ([string, number] | null)[]
): OfferPage => {
  const base = createOfferPage('t')
  return {
    ...base,
    layout,
    slots: base.slots.map((_, index) => {
      const slot = slots[index]
      return slot ? { product: product(slot[0]), priceInCents: slot[1] } : null
    })
  }
}

describe('getOfferSignItems', () => {
  test('takes the products the posters show, each once with the first price shown', () => {
    const items = getOfferSignItems([
      page(3, [['a', 990], null, ['b', 0], ['hidden', 500]]),
      page(4, [
        ['b', 1200],
        ['a', 1500],
        ['c', 300]
      ])
    ])

    expect(
      items.map(({ product: { id }, priceInCents }) => [id, priceInCents])
    ).toEqual([
      ['a', 990],
      ['b', 0],
      ['c', 300]
    ])
  })
})

describe('createOfferSigns', () => {
  test('adds a promotion sign per product not yet listed, keeping a missing price at 0', () => {
    const items = getOfferSignItems([
      page(4, [
        ['a', 990],
        ['b', 0],
        ['c', 300]
      ])
    ])

    const { signs, skipped } = createOfferSigns(
      items,
      [sign('c', { style: 'regular', priceInCents: 250 })],
      { size: 'faixa', banner: 'OFERTA' }
    )

    expect(skipped).toBe(1)
    expect(signs).toEqual([
      {
        product: product('a'),
        priceInCents: 990,
        style: 'promotion',
        banner: 'OFERTA',
        size: 'faixa',
        copies: 1
      },
      {
        product: product('b'),
        priceInCents: 0,
        style: 'promotion',
        banner: 'OFERTA',
        size: 'faixa',
        copies: 1
      }
    ])
  })
})

describe('groupSignsBySize', () => {
  test('groups the signs in the order of the sizes, keeping the list order in each', () => {
    const groups = groupSignsBySize([
      sign('a', { size: 'faixa' }),
      sign('b', { size: 'paisagem-4' }),
      sign('c', { size: 'faixa' }),
      sign('d', { size: 'retrato-2' })
    ])

    expect(
      groups.map(({ size, signs }) => [
        size,
        signs.map(({ product }) => product.id).join('')
      ])
    ).toEqual([
      ['paisagem-4', 'b'],
      ['faixa', 'ac'],
      ['retrato-2', 'd']
    ])
  })
})

describe('applySignChanges', () => {
  test('changes only the targeted signs and keeps their order and prices', () => {
    const signs = applySignChanges(
      [
        sign('a', { style: 'regular', size: 'paisagem-4' }),
        sign('b', { style: 'regular', size: 'paisagem-4' }),
        sign('c', { style: 'regular', size: 'faixa', priceInCents: 500 })
      ],
      ({ product }) => product.id !== 'b',
      { style: 'promotion', banner: 'OFERTA', size: 'retrato-1', copies: 3 }
    )

    expect(
      signs.map(({ product, style, banner, size, copies, priceInCents }) => [
        product.id,
        style,
        banner,
        size,
        copies,
        priceInCents
      ])
    ).toEqual([
      ['a', 'promotion', 'OFERTA', 'retrato-1', 3, 990],
      ['b', 'regular', 'PROMOÇÃO', 'paisagem-4', 1, 990],
      ['c', 'promotion', 'OFERTA', 'retrato-1', 3, 500]
    ])
  })

  test('keeps the banner on a regular sign, for when it turns into a promotion', () => {
    const [changed] = applySignChanges(
      [sign('a', { style: 'regular' })],
      () => true,
      { banner: 'OFERTA' }
    )

    expect(changed).toMatchObject({ style: 'regular', banner: 'OFERTA' })
  })
})

describe('getCommonValue', () => {
  test('gives the value every sign shares, or null when they differ', () => {
    const signs = [
      sign('a', { style: 'promotion', copies: 2 }),
      sign('b', { style: 'promotion', copies: 3 })
    ]

    expect(getCommonValue(signs, 'style')).toBe('promotion')
    expect(getCommonValue(signs, 'copies')).toBeNull()
  })
})
