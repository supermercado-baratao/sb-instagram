import { describe, expect, test } from 'vitest'

import type { StoreSystemMatch } from './schema'
import { describePriceRefresh, getStorePrice } from './store-system'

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
