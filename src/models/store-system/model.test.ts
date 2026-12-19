// @vitest-environment node
import { randomUUID } from 'node:crypto'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { productCodes, products } from '@/infra/database/schema'

import { storeSystemModel } from './model'
import type { StoreSystemMatch } from './schema'

const URL = 'http://192.168.0.10:3333/api'

const setup = () => {
  const database = drizzle({ client: new Database(':memory:'), relations })
  migrate(database, { migrationsFolder })

  const addProduct = (codes: string[]) => {
    const id = randomUUID()
    database.insert(products).values({ id, description: 'Produto' }).run()
    database
      .insert(productCodes)
      .values(codes.map((code) => ({ productId: id, code })))
      .run()
    return id
  }

  return { database, addProduct }
}

const match = (
  store: StoreSystemMatch['product']['store']
): StoreSystemMatch => ({
  matchedBy: 'barcode',
  matchedCode: { code: '7894900011807', unit: 'UN', quantity: 1 },
  product: {
    id: 10_263,
    description: 'REFRIG COCA COLA 1,5L',
    shortDescription: 'REFRIG COCA 1,5L',
    unit: 'UN',
    codes: [{ code: '7894900011807', unit: 'UN', quantity: 1 }],
    store
  }
})

const store = (priceInCents: number, active = true) => ({
  active,
  priceInCents,
  nextDayPriceInCents: priceInCents + 100,
  costInCents: 500
})

// Answers each code from the table, and 404 for any other
const stubSystem = (answers: Record<string, unknown>) => {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const code = decodeURIComponent(String(input).split('/').at(-1) ?? '')
    const answer = answers[code]
    if (answer instanceof Error) throw answer
    if (typeof answer === 'number')
      return new Response(null, { status: answer })
    return answer === undefined
      ? new Response(null, { status: 404 })
      : Response.json(answer)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('settings', () => {
  test('keeps the saved key when the form leaves it blank', async () => {
    const { database } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: 'secret' })
    storeSystemModel.save(database, { url: `${URL}/v2`, apiKey: '' })

    expect(storeSystemModel.findSettings(database)).toEqual({
      url: `${URL}/v2`,
      hasApiKey: true,
      unused: false
    })

    const fetchMock = stubSystem({ health: { status: 'ok' } })
    await storeSystemModel.testConnection(database, { url: URL, apiKey: '' })
    expect(fetchMock).toHaveBeenCalledWith(
      new globalThis.URL(`${URL}/health`),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer secret' })
      })
    )
  })

  test('turns the store system off when the address is cleared', () => {
    const { database } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: 'secret' })
    storeSystemModel.save(database, { url: '', apiKey: '' })

    expect(storeSystemModel.findStatus(database)).toBe('setup')
  })

  test('forgets the address and the key of a store that uses no system', async () => {
    const { database, addProduct } = setup()
    const id = addProduct(['1'])
    storeSystemModel.save(database, { url: URL, apiKey: 'secret' })
    expect(storeSystemModel.findStatus(database)).toBe('on')

    expect(
      storeSystemModel.save(database, { url: URL, apiKey: '', unused: true })
    ).toEqual({ url: '', hasApiKey: false, unused: true })
    expect(storeSystemModel.findStatus(database)).toBe('unused')
    await expect(
      storeSystemModel.findPrice(database, id)
    ).resolves.toBeUndefined()
  })

  test('refuses an address that is not http', () => {
    const { database } = setup()

    expect(() =>
      storeSystemModel.save(database, { url: '192.168.0.10', apiKey: '' })
    ).toThrow('Digite o endereço completo')
  })
})

describe('findPrice', () => {
  test('takes the first code the system prices, with today’s price', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    const id = addProduct(['1', '2', '3'])
    const fetchMock = stubSystem({
      '2': match(store(899, false)),
      '3': match(store(999))
    })

    await expect(storeSystemModel.findPrice(database, id)).resolves.toBe(999)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  test('finds no price for a product the store doesn’t sell', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    stubSystem({ '1': match(null) })

    await expect(
      storeSystemModel.findPrice(database, addProduct(['1']))
    ).resolves.toBeUndefined()
  })

  test('asks nothing while the store system is off', async () => {
    const { database, addProduct } = setup()
    const fetchMock = stubSystem({})

    await expect(
      storeSystemModel.findPrice(database, addProduct(['1']))
    ).resolves.toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test.each([
    [new TypeError('fetch failed'), 'Não foi possível conectar'],
    [401, 'recusou a chave'],
    [500, 'respondeu com um erro'],
    [{ product: {} }, 'formato que o app não entende']
  ])('explains a failure of %j', async (answer, message) => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    stubSystem({ '1': answer })

    await expect(
      storeSystemModel.findPrice(database, addProduct(['1']))
    ).rejects.toThrow(message)
  })
})

describe('refreshPrices', () => {
  test('prices what the system finds and counts the rest', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    const priced = addProduct(['1'])
    const missing = addProduct(['2'])
    const failed = addProduct(['3'])
    stubSystem({ '1': match(store(899)), '3': 500 })

    await expect(
      storeSystemModel.refreshPrices(database, [priced, missing, failed])
    ).resolves.toEqual({ prices: { [priced]: 899 }, missing: 1, failed: 1 })
  })

  test('fails as a whole when the system fails on every product', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    stubSystem({ '1': new TypeError('fetch failed') })

    await expect(
      storeSystemModel.refreshPrices(database, [addProduct(['1'])])
    ).rejects.toThrow('Não foi possível conectar')
  })
})

// Answers the offer check with the given answer, keeping the requests it got
const stubOfferCheck = (
  answer: unknown | ((body: { items: { codes: string[] }[] }) => unknown)
) => {
  const fetchMock = vi.fn(
    async (_input: string | URL | Request, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body))
      const result = typeof answer === 'function' ? answer(body) : answer
      if (typeof result === 'number') {
        return new Response(null, { status: result })
      }
      return Response.json(result)
    }
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const okResult = (code: string) => ({
  code,
  status: 'ok',
  checkDigitValid: true,
  match: { ...match(store(899)), matchedCode: null },
  suggestions: []
})

describe('checkOffer', () => {
  test('sends each product once, with its codes, description and price', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: 'secret' })
    const single = addProduct(['7894900011807'])
    const group = addProduct(['2', '1'])
    const fetchMock = stubOfferCheck(
      ({ items }: { items: { codes: string[] }[] }) => ({
        summary: {},
        items: items.map(({ codes }) => ({
          status: 'ok',
          results: codes.map((code) => okResult(code))
        }))
      })
    )

    const checks = await storeSystemModel.checkOffer(database, [
      { productId: single, priceInCents: 899 },
      { productId: group, priceInCents: 1290 },
      { productId: single, priceInCents: 899 }
    ])

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toBe(`${URL}/offers/validate`)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      items: [
        {
          description: 'Produto',
          codes: ['7894900011807'],
          priceInCents: 899
        },
        { description: 'Produto', codes: ['1', '2'], priceInCents: 1290 }
      ]
    })
    expect(
      checks.map(({ productId, priceInCents }) => [productId, priceInCents])
    ).toEqual([
      [single, 899],
      [group, 1290]
    ])
  })

  test('keeps what the system holds for each code', async () => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    const id = addProduct(['7894900011808'])
    stubOfferCheck({
      items: [
        {
          status: 'not_found',
          results: [
            {
              code: '7894900011808',
              status: 'not_found',
              checkDigitValid: false,
              match: null,
              suggestions: [
                { code: '7894900011807', product: match(null).product }
              ]
            }
          ]
        }
      ]
    })

    const [check] = await storeSystemModel.checkOffer(database, [
      { productId: id, priceInCents: 899 }
    ])

    expect(check.results).toEqual([
      {
        code: '7894900011808',
        status: 'not_found',
        storePriceInCents: null,
        nextDayPriceInCents: null,
        costInCents: null,
        suggestions: [
          { code: '7894900011807', description: 'REFRIG COCA COLA 1,5L' }
        ]
      }
    ])
  })

  test.each([
    [401, 'recusou a chave'],
    [500, 'respondeu com um erro'],
    [{ items: [] }, 'formato que o app não entende'],
    [
      { items: [{ status: 'unknown', results: [] }] },
      'formato que o app não entende'
    ]
  ])('explains a failure of %j', async (answer, message) => {
    const { database, addProduct } = setup()
    storeSystemModel.save(database, { url: URL, apiKey: '' })
    stubOfferCheck(answer)

    await expect(
      storeSystemModel.checkOffer(database, [
        { productId: addProduct(['1']), priceInCents: 899 }
      ])
    ).rejects.toThrow(message)
  })

  test('refuses to check while the store system is off', async () => {
    const { database, addProduct } = setup()
    const fetchMock = stubOfferCheck({ items: [] })

    await expect(
      storeSystemModel.checkOffer(database, [
        { productId: addProduct(['1']), priceInCents: 899 }
      ])
    ).rejects.toThrow('Configure o sistema da loja')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
