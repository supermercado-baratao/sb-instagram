// @vitest-environment node
import { randomUUID } from 'node:crypto'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { priceSigns, productCodes, products } from '@/infra/database/schema'
import { SaveConflictError } from '@/infra/errors'
import { offerModel } from '@/models/offer/model'
import { createOfferContent } from '@/models/offer/offer'
import { productModel } from '@/models/product/model'
import { storeSystemModel } from '@/models/store-system/model'

import { signModel } from './model'
import type { StoredSign } from './sign-list'

const setup = () => {
  const database = drizzle({ client: new Database(':memory:'), relations })
  migrate(database, { migrationsFolder })

  const addProduct = (description: string, code: string) => {
    const id = randomUUID()
    database.insert(products).values({ id, description }).run()
    database.insert(productCodes).values({ productId: id, code }).run()
    return id
  }

  return { database, addProduct }
}

const sign = (productId: string): StoredSign => ({
  productId,
  priceInCents: 1290,
  style: 'regular',
  banner: 'PROMOÇÃO',
  size: 'paisagem-4',
  templateId: 'principal',
  copies: 1,
  profile: null
})

const placeInOffer = (
  database: ReturnType<typeof setup>['database'],
  productId: string,
  priceInCents: number
) => {
  const product = productModel.findById(database, productId)
  if (!product) throw new Error('missing product')
  const content = createOfferContent('principal')
  content.pages[0].slots[0] = { product, priceInCents }
  offerModel.save(database, content, offerModel.findVersion(database))
}

const stubStorePrice = (priceInCents: number) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        matchedBy: 'barcode',
        matchedCode: null,
        product: {
          id: 1,
          description: 'ARROZ',
          shortDescription: null,
          unit: null,
          codes: [],
          store: {
            active: true,
            priceInCents,
            nextDayPriceInCents: null,
            costInCents: null
          }
        }
      })
    )
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('findCurrent', () => {
  test('has no list until the first save', () => {
    expect(signModel.findCurrent(setup().database)).toBeUndefined()
  })

  test('drops the signs of a deleted product and the ones it no longer reads', () => {
    const { database, addProduct } = setup()
    const kept = addProduct('Arroz', '1')
    const deleted = addProduct('Feijão', '2')
    signModel.save(
      database,
      {
        combineSizes: true,
        signs: [sign(kept), sign(deleted), { ...sign(kept), copies: 3 }]
      },
      signModel.findVersion(database)
    )
    productModel.remove(database, deleted)

    expect(
      signModel
        .findCurrent(database)
        ?.signs.map(({ product, copies }) => [product.description, copies])
    ).toEqual([
      ['Arroz', 1],
      ['Arroz', 3]
    ])
  })

  test('reads a sign saved before profiles (#172) and its own template (#180)', () => {
    const { database, addProduct } = setup()
    const before = {
      productId: addProduct('Arroz', '1'),
      priceInCents: 990,
      style: 'regular',
      banner: 'PROMOÇÃO',
      size: 'paisagem-4',
      copies: 1
    }
    database
      .insert(priceSigns)
      .values({
        id: 1,
        content: { templateId: 'principal', signs: [before] },
        updatedAt: new Date()
      })
      .run()

    expect(signModel.findCurrent(database)?.signs[0]).toMatchObject({
      profile: null,
      templateId: 'principal'
    })
  })
})

describe('save', () => {
  test('refuses a save made from a list another save replaced (#169)', () => {
    const { database, addProduct } = setup()
    const product = addProduct('Arroz', '1')
    const empty = { combineSizes: true, signs: [] }
    const { version: opened } = signModel.save(database, empty, null)
    const { version: savedAt } = signModel.save(
      database,
      { combineSizes: true, signs: [sign(product)] },
      opened
    )

    expect(savedAt).toBeGreaterThan(opened ?? 0)
    expect(() => signModel.save(database, empty, opened)).toThrow(
      new SaveConflictError(savedAt ?? 0)
    )
    expect(signModel.findCurrent(database)?.signs).toHaveLength(1)
    expect(signModel.findVersion(database)).toBe(savedAt)
  })
})

describe('findPrice', () => {
  test('takes the offer’s price before the store system’s', async () => {
    const { database, addProduct } = setup()
    const id = addProduct('Arroz', '1')
    placeInOffer(database, id, 2490)
    storeSystemModel.save(database, { url: 'http://sistema', apiKey: '' })
    stubStorePrice(2790)

    expect(await signModel.findPrice(database, id)).toEqual({
      priceInCents: 2490,
      source: 'offer'
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  test('takes the store system’s price for a product out of the offer', async () => {
    const { database, addProduct } = setup()
    const id = addProduct('Arroz', '1')
    placeInOffer(database, addProduct('Feijão', '2'), 990)
    storeSystemModel.save(database, { url: 'http://sistema', apiKey: '' })
    stubStorePrice(2790)

    expect(await signModel.findPrice(database, id)).toEqual({
      priceInCents: 2790,
      source: 'store-system'
    })
  })

  test('has no price without the offer or the store system', async () => {
    const { database, addProduct } = setup()

    expect(
      await signModel.findPrice(database, addProduct('Arroz', '1'))
    ).toBeUndefined()
  })
})
