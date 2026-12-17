import { describe, expect, test } from 'vitest'

import type { Product } from '@/models/product/product'

import {
  createSign,
  findSignWithoutPrice,
  getSignSheets,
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
