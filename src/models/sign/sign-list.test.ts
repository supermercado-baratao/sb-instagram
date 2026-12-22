import { describe, expect, test } from 'vitest'

import { createOfferPage, type OfferPage } from '@/models/offer/offer'
import type { PosterLayout } from '@/models/poster/poster'
import type { Product } from '@/models/product/product'

import {
  applySignChanges,
  createOfferSigns,
  createSigns,
  findSignWithoutPrice,
  getCommonKind,
  getCommonValue,
  getInitialLook,
  getOfferSignItems,
  groupSignsBySize,
  isSameSignList,
  type NewSignLook,
  type SignItem,
  withKnownSizes
} from './sign-list'
import { DEFAULT_SIGN_SIZES } from './size'

const product = (id: string): Product => ({
  id,
  description: `Produto ${id}`,
  unit: null,
  voiceText: null,
  signName: null,
  brand: null,
  signUnit: null,
  photo: null,
  codes: [id]
})

const sign = (id: string, changes: Partial<SignItem> = {}): SignItem => ({
  ...createSigns(
    product(id),
    getInitialLook(undefined, 'principal', DEFAULT_SIGN_SIZES),
    null
  )[0],
  priceInCents: 990,
  ...changes
})

const ana = { name: 'Ana', textFontId: null, numberFontId: null }

const look: NewSignLook = {
  style: 'promotion',
  banner: 'OFERTA',
  sizes: ['paisagem-4', 'faixa'],
  templateId: 'acougue'
}

test('createSigns makes one sign per size, with one copy, no price and the adder’s profile', () => {
  const base = {
    product: product('b'),
    priceInCents: 0,
    style: 'promotion',
    banner: 'OFERTA',
    templateId: 'acougue',
    copies: 1,
    profile: ana
  }

  expect(createSigns(product('b'), look, ana)).toEqual([
    { ...base, size: 'paisagem-4' },
    { ...base, size: 'faixa' }
  ])
})

test('getInitialLook repeats the last sign’s look, or the defaults in the given template', () => {
  expect(
    getInitialLook(sign('a', { size: 'faixa' }), 'acougue', DEFAULT_SIGN_SIZES)
  ).toEqual({
    style: 'regular',
    banner: 'PROMOÇÃO',
    sizes: ['faixa'],
    templateId: 'principal'
  })
  expect(
    getInitialLook(undefined, 'acougue', DEFAULT_SIGN_SIZES)
  ).toMatchObject({ sizes: ['paisagem-4'], templateId: 'acougue' })
})

test('getInitialLook takes the first size when the store no longer has the last one', () => {
  const sizes = DEFAULT_SIGN_SIZES.filter(({ id }) => id !== 'paisagem-4')

  expect(getInitialLook(undefined, 'acougue', sizes).sizes).toEqual([
    'paisagem-1'
  ])
})

test('withKnownSizes moves a sign of a removed size to the first size', () => {
  const sizes = DEFAULT_SIGN_SIZES.filter(({ id }) => id !== 'faixa')

  expect(
    withKnownSizes(
      [sign('a', { size: 'faixa' }), sign('b', { size: 'retrato-2' })],
      sizes
    ).map(({ size }) => size)
  ).toEqual(['paisagem-1', 'retrato-2'])
})

test('findSignWithoutPrice finds the first sign with no price', () => {
  expect(findSignWithoutPrice([sign('a'), sign('b')])).toBe(-1)
  expect(
    findSignWithoutPrice([sign('a'), sign('b', { priceInCents: 0 })])
  ).toBe(1)
})

test('isSameSignList compares the products by id only', () => {
  const list = {
    combineSizes: true,
    signs: [sign('a')]
  }
  const fixed = {
    ...list,
    signs: [{ ...list.signs[0], product: { ...product('a'), brand: 'Tio' } }]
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
  test('adds a promotion sign per product and size not yet listed, keeping a missing price at 0', () => {
    const items = getOfferSignItems([
      page(4, [
        ['a', 990],
        ['b', 0]
      ])
    ])

    const { signs, skipped } = createOfferSigns(
      items,
      [sign('a', { size: 'faixa', priceInCents: 250 })],
      look,
      ana
    )

    expect(skipped).toBe(1)
    expect(
      signs.map(({ product, size, style, priceInCents }) => [
        product.id,
        size,
        style,
        priceInCents
      ])
    ).toEqual([
      ['a', 'paisagem-4', 'promotion', 990],
      ['b', 'paisagem-4', 'promotion', 0],
      ['b', 'faixa', 'promotion', 0]
    ])
  })
})

describe('groupSignsBySize', () => {
  test('groups the signs in the order of the sizes, keeping the list order in each', () => {
    const groups = groupSignsBySize(
      [
        sign('a', { size: 'faixa' }),
        sign('b', { size: 'paisagem-4' }),
        sign('c', { size: 'faixa' }),
        sign('d', { size: 'retrato-2' })
      ],
      DEFAULT_SIGN_SIZES
    )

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

test('getCommonKind ignores the banner a regular sign keeps', () => {
  const regular = sign('a', { banner: 'OFERTA' })

  expect(getCommonKind([regular, sign('b')])).toBe('regular')
  expect(getCommonKind([regular, sign('b', { style: 'promotion' })])).toBeNull()
})
