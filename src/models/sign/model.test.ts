// @vitest-environment node
import { randomUUID } from 'node:crypto'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import {
  priceSigns,
  productCodes,
  products,
  signSettings
} from '@/infra/database/schema'
import { AppError, SaveConflictError } from '@/infra/errors'
import { offerModel } from '@/models/offer/model'
import { createOfferContent } from '@/models/offer/offer'
import { productModel } from '@/models/product/model'
import { storeSystemModel } from '@/models/store-system/model'

import { signModel } from './model'
import type { StoredSign } from './sign-list'
import { DEFAULT_SIGN_SIZES, type SignSizeDraft } from './size'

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

const gondola: SignSizeDraft = {
  id: null,
  name: 'Gôndola, 10 x 3 cm',
  orientation: 'landscape',
  mode: 'measures',
  columns: 1,
  rows: 1,
  width: 100,
  height: 30,
  padding: 2,
  layout: 'strip'
}

describe('sign settings (#192)', () => {
  test('starts with the default sizes and no color changes', () => {
    const { database } = setup()

    expect(signModel.findSettings(database)).toEqual({
      sizes: DEFAULT_SIGN_SIZES,
      colors: {}
    })
    expect(signModel.findSettingsVersion(database)).toBeNull()
  })

  test('saves the sizes with new ids and the colors, against the version it opened', () => {
    const { database } = setup()
    const { settings, version } = signModel.saveSettings(
      database,
      {
        sizes: [
          ...DEFAULT_SIGN_SIZES,
          { ...gondola, name: ' Gôndola, 10 x 3 cm ' }
        ],
        colors: { principal: { price: '#000000' } }
      },
      null
    )

    expect(settings.sizes.at(-1)).toMatchObject({
      id: 'gondola-10-x-3-cm',
      name: 'Gôndola, 10 x 3 cm'
    })
    expect(settings.colors).toEqual({ principal: { price: '#000000' } })
    expect(() =>
      signModel.saveSettings(
        database,
        { sizes: DEFAULT_SIGN_SIZES, colors: {} },
        null
      )
    ).toThrow(new SaveConflictError(version ?? 0))
  })

  test('refuses sizes that break the rules', () => {
    const { database } = setup()

    expect(() =>
      signModel.saveSettings(
        database,
        { sizes: [{ ...gondola, width: 400 }], colors: {} },
        null
      )
    ).toThrow(new AppError('A largura vai de 20 a 297 mm nesta folha.'))
  })

  test('refuses to remove a size the saved list prints, and moves the others’ signs when read', () => {
    const { database, addProduct } = setup()
    const product = addProduct('Arroz', '1')
    signModel.save(
      database,
      { combineSizes: true, signs: [sign(product)] },
      null
    )
    const withoutQuarter = DEFAULT_SIGN_SIZES.filter(
      ({ id }) => id !== 'paisagem-4'
    )

    expect(() =>
      signModel.saveSettings(
        database,
        { sizes: withoutQuarter, colors: {} },
        null
      )
    ).toThrow(/Paisagem, 4 por folha está em placas salvas/)

    signModel.saveSettings(
      database,
      {
        sizes: DEFAULT_SIGN_SIZES.filter(({ id }) => id !== 'faixa'),
        colors: {}
      },
      null
    )
    expect(signModel.listUsedSizes(database)).toEqual(['paisagem-4'])
  })

  test('drops a stored size or color it no longer reads, and falls back to the defaults with none left', () => {
    const { database } = setup()
    const write = (content: unknown) =>
      database
        .insert(signSettings)
        .values({ id: 1, content, updatedAt: new Date() })
        .onConflictDoUpdate({ target: signSettings.id, set: { content } })
        .run()

    write({
      sizes: [
        { ...gondola, id: 'gondola' },
        { ...gondola, id: 'x', columns: 'a' }
      ],
      colors: { principal: { price: '#000000', name: 'red', other: '#111111' } }
    })
    expect(signModel.findSettings(database)).toEqual({
      sizes: [{ ...gondola, id: 'gondola' }],
      colors: { principal: { price: '#000000' } }
    })

    write({ sizes: [] })
    expect(signModel.findSettings(database).sizes).toEqual(DEFAULT_SIGN_SIZES)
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
