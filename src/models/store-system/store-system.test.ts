import { describe, expect, test } from 'vitest'

import type { OfferItem } from '@/models/offer/offer'

import {
  type OfferCheckStatus,
  offerCheckStatuses,
  type StoreSystemMatch
} from './schema'
import {
  describeOfferCheck,
  describeOfferCheckItem,
  describePriceRefresh,
  findOfferCheck,
  getOfferCheckLevel,
  getStorePrice,
  type OfferCheckCode,
  type OfferCheckItem
} from './store-system'

const withStore = (
  store: StoreSystemMatch['product']['store']
): StoreSystemMatch => ({
  matchedBy: 'id',
  matchedCode: { code: '123', unit: 'KG', quantity: 1 },
  product: {
    id: 123,
    description: 'PICANHA BOVINA',
    shortDescription: 'PICANHA',
    unit: 'KG',
    codes: [{ code: '123', unit: 'KG', quantity: 1 }],
    store
  }
})

describe('getStorePrice', () => {
  test('takes today’s price, not the next day’s', () => {
    const match = withStore({
      active: true,
      priceInCents: 6990,
      nextDayPriceInCents: 5990,
      costInCents: 4000
    })

    expect(getStorePrice(match)).toBe(6990)
  })

  test.each([
    ['not sold by the store', null],
    [
      'inactive',
      {
        active: false,
        priceInCents: 6990,
        nextDayPriceInCents: 6990,
        costInCents: 0
      }
    ],
    [
      'without a price',
      { active: true, priceInCents: 0, nextDayPriceInCents: 0, costInCents: 0 }
    ],
    [
      'whose price the system doesn’t hold',
      {
        active: true,
        priceInCents: null,
        nextDayPriceInCents: null,
        costInCents: null
      }
    ]
  ])('has no price for a product %s', (_, store) => {
    expect(getStorePrice(withStore(store))).toBeUndefined()
  })
})

describe('describePriceRefresh', () => {
  test('counts the changed prices', () => {
    expect(
      describePriceRefresh({ found: 18, changed: 3, missing: 0, failed: 0 })
    ).toBe('18 preços conferidos com o sistema da loja, 3 mudaram.')
  })

  test('names the products that kept their price', () => {
    expect(
      describePriceRefresh({ found: 1, changed: 0, missing: 2, failed: 1 })
    ).toBe(
      '1 preço conferido com o sistema da loja, nenhum mudou. 2 produtos não encontrados ou inativos mantiveram o preço. Não foi possível consultar 1 produto, que manteve o preço.'
    )
  })

  test('says when no product has a price there', () => {
    expect(
      describePriceRefresh({ found: 0, changed: 0, missing: 4, failed: 0 })
    ).toBe('Nenhum produto da oferta tem preço no sistema da loja.')
  })
})

const PRODUCT_ID = '0b6f3c1e-5d2a-4f8b-9c1d-2e3f4a5b6c7d'

const codeResult = (
  code: string,
  status: OfferCheckStatus,
  changes: Partial<OfferCheckCode> = {}
): OfferCheckCode => ({
  code,
  status,
  storePriceInCents: 949,
  nextDayPriceInCents: 799,
  costInCents: 950,
  suggestions: [],
  ...changes
})

const checked = (results: OfferCheckCode[]): OfferCheckItem => ({
  productId: PRODUCT_ID,
  priceInCents: 899,
  codes: results.map(({ code }) => code),
  // The API sends the worst status of the item's codes
  status:
    offerCheckStatuses.find((status) =>
      results.some((result) => result.status === status)
    ) ?? 'ok',
  results
})

describe('describeOfferCheckItem', () => {
  test.each([
    ['not_found', 'Código não encontrado no sistema da loja.'],
    ['not_in_store', 'Produto sem cadastro nesta loja no sistema.'],
    ['inactive', 'Produto inativo no sistema da loja.'],
    ['price_mismatch', 'Preço no caixa: R$ 9,49.'],
    ['next_day_price_differs', 'Amanhã o preço no caixa muda para R$ 7,99.'],
    ['below_cost', 'Abaixo do custo, de R$ 9,50.']
  ] as const)('explains %s', (status, message) => {
    const item = checked([codeResult('1', status)])

    expect(describeOfferCheckItem(item)).toEqual([message])
  })

  test('says a product is right in one line', () => {
    const item = checked([codeResult('1', 'ok'), codeResult('2', 'ok')])

    expect(describeOfferCheckItem(item)).toEqual([
      'Preço confere com o sistema da loja.'
    ])
  })

  test('explains a price the system doesn’t hold', () => {
    const item = checked([
      codeResult('1', 'price_mismatch', { storePriceInCents: null })
    ])

    expect(describeOfferCheckItem(item)).toEqual(['O preço no caixa é outro.'])
  })

  test('names each code with a problem, the worst first', () => {
    const item = checked([
      codeResult('1', 'price_mismatch'),
      codeResult('2', 'ok'),
      codeResult('3', 'not_found')
    ])

    expect(describeOfferCheckItem(item)).toEqual([
      'Código 3: Código não encontrado no sistema da loja.',
      'Código 1: Preço no caixa: R$ 9,49.'
    ])
  })
})

describe('getOfferCheckLevel', () => {
  test.each([
    ['ok', 'ok'],
    ['below_cost', 'warning'],
    ['next_day_price_differs', 'warning'],
    ['price_mismatch', 'error'],
    ['inactive', 'error'],
    ['not_in_store', 'error'],
    ['not_found', 'error']
  ] as const)('takes %s as %s', (status, level) => {
    expect(getOfferCheckLevel(status)).toBe(level)
  })
})

describe('describeOfferCheck', () => {
  test('counts the products by status, from the best to the worst', () => {
    const items = [
      ...Array.from({ length: 12 }, () => checked([codeResult('1', 'ok')])),
      checked([codeResult('2', 'price_mismatch')]),
      checked([codeResult('3', 'price_mismatch')]),
      checked([codeResult('4', 'not_found')])
    ]

    expect(describeOfferCheck(items)).toBe(
      '12 ok, 2 com preço diferente e 1 não encontrado.'
    )
  })
})

describe('findOfferCheck', () => {
  const check = checked([codeResult('1234', 'ok')])
  const checks = { [PRODUCT_ID]: check }
  const item: OfferItem = {
    product: {
      id: PRODUCT_ID,
      codes: ['1234'],
      description: 'Picanha bovina',
      unit: 'Kg',
      voiceText: null,
      signName: null,
      signBrand: null,
      signUnit: null,
      photo: null
    },
    priceInCents: 899
  }

  test('stands while the product keeps the checked price and codes', () => {
    expect(findOfferCheck(checks, item)).toBe(check)
  })

  test('goes away when the price changes', () => {
    expect(findOfferCheck(checks, { ...item, priceInCents: 999 })).toBe(
      undefined
    )
  })

  test('goes away when the codes change', () => {
    const product = { ...item.product, codes: ['1234', '5678'] }

    expect(findOfferCheck(checks, { ...item, product })).toBe(undefined)
  })
})
