import 'server-only'

import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  checkStoreSystemHealth,
  fetchStoreSystemProduct,
  postStoreSystemOfferCheck,
  type StoreSystemConnection,
  StoreSystemError,
  type StoreSystemFailure
} from '@/infra/store-system-client'
import { productModel } from '@/models/product/model'
import { getProductName, type Product } from '@/models/product/product'
import { storeSystemRepo } from '@/repositories/store-system-repo'

import {
  offerCheckRequestSchema,
  offerCheckResponseSchema,
  productIdsSchema,
  storeSystemMatchSchema,
  storeSystemSettingsSchema
} from './schema'
import {
  getStorePrice,
  type OfferCheckItem,
  type OfferCheckRequestItem,
  type StoreSystemStatus,
  toOfferCheckItems
} from './store-system'

export type StoreSystemSettings = {
  url: string
  // The key never goes back to the browser, only whether there is one
  hasApiKey: boolean
  unused: boolean
}

const FAILURE_MESSAGES: Record<StoreSystemFailure | 'invalid', string> = {
  unreachable:
    'Não foi possível conectar ao sistema da loja. Confira o endereço em Configurações e se o sistema está ligado.',
  unauthorized:
    'O sistema da loja recusou a chave. Confira a chave em Configurações.',
  unavailable: 'O sistema da loja respondeu com um erro. Tente de novo.',
  invalid:
    'O sistema da loja respondeu num formato que o app não entende. Confira se o endereço é o da API de produtos.'
}

// Few at a time, so a long offer neither waits on each product nor floods the store's system
const REFRESH_CONCURRENCY = 4

const findConnection = (
  database: Database
): StoreSystemConnection | undefined => {
  const row = storeSystemRepo.findCurrent(database)
  return row && row.url !== ''
    ? { url: row.url, apiKey: row.apiKey }
    : undefined
}

const findSettings = (database: Database): StoreSystemSettings => {
  const row = storeSystemRepo.findCurrent(database)
  return {
    url: row?.url ?? '',
    hasApiKey: Boolean(row?.apiKey),
    unused: row?.url === ''
  }
}

const findStatus = (database: Database): StoreSystemStatus => {
  const { url, unused } = findSettings(database)
  if (unused) return 'unused'
  return url === '' ? 'setup' : 'on'
}

// A blank key keeps the saved one, since the form never shows it
const toConnection = (database: Database, input: unknown) => {
  const { url, apiKey, removeApiKey } = storeSystemSettingsSchema.parse(input)
  if (removeApiKey) return { url, apiKey: '' }
  return { url, apiKey: apiKey || findConnection(database)?.apiKey || '' }
}

const save = (database: Database, input: unknown) => {
  const connection = toConnection(database, input)
  if (storeSystemSettingsSchema.parse(input).unused) {
    storeSystemRepo.write(database, { url: '', apiKey: '' })
  } else if (connection.url === '') storeSystemRepo.remove(database)
  else storeSystemRepo.write(database, connection)
  return findSettings(database)
}

const toAppError = (error: unknown) =>
  error instanceof StoreSystemError
    ? new AppError(FAILURE_MESSAGES[error.failure], { cause: error })
    : error

const testConnection = async (database: Database, input: unknown) => {
  const connection = toConnection(database, input)
  if (connection.url === '') {
    throw new AppError('Digite o endereço do sistema da loja para testar.')
  }
  try {
    await checkStoreSystemHealth(connection)
  } catch (error) {
    throw toAppError(error)
  }
}

// The first code the system prices wins, in the product's order (#154)
const findProductPrice = async (
  connection: StoreSystemConnection,
  product: Product
) => {
  for (const code of product.codes) {
    let answer: unknown
    try {
      answer = await fetchStoreSystemProduct(connection, code)
    } catch (error) {
      throw toAppError(error)
    }
    if (answer === undefined) continue
    const match = storeSystemMatchSchema.safeParse(answer)
    if (!match.success) {
      throw new AppError(FAILURE_MESSAGES.invalid, { cause: match.error })
    }
    const price = getStorePrice(match.data)
    if (price !== undefined) return price
  }
}

// Undefined when the store system is off or doesn't price the product
const findPrice = async (database: Database, productId: unknown) => {
  const connection = findConnection(database)
  if (!connection) return
  const [id] = productIdsSchema.parse([productId])
  const product = productModel.findById(database, id)
  return product && findProductPrice(connection, product)
}

export type PriceRefresh = {
  prices: Record<string, number>
  missing: number
  failed: number
}

const mapWithConcurrency = async <TItem, TResult>(
  items: TItem[],
  limit: number,
  map: (item: TItem) => Promise<TResult>
) => {
  const results: TResult[] = []
  let next = 0
  const work = async () => {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await map(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, work))
  return results
}

// A product the system fails on keeps its price, unless it fails on every one, which is a
// connection to fix rather than a product
const refreshPrices = async (
  database: Database,
  productIds: unknown
): Promise<PriceRefresh> => {
  const connection = findConnection(database)
  if (!connection) {
    throw new AppError(
      'Configure o sistema da loja em Configurações para atualizar os preços.'
    )
  }
  const ids = [...new Set(productIdsSchema.parse(productIds))]
  const products = ids.flatMap((id) => {
    const product = productModel.findById(database, id)
    return product ? [product] : []
  })

  const outcomes = await mapWithConcurrency(
    products,
    REFRESH_CONCURRENCY,
    async (product) => {
      try {
        return { product, price: await findProductPrice(connection, product) }
      } catch (error) {
        return { product, error }
      }
    }
  )

  const failures = outcomes.filter((outcome) => 'error' in outcome)
  if (failures.length > 0 && failures.length === outcomes.length) {
    throw failures[0].error
  }

  const prices: Record<string, number> = {}
  let missing = 0
  for (const outcome of outcomes) {
    if ('error' in outcome) continue
    if (outcome.price === undefined) missing += 1
    else prices[outcome.product.id] = outcome.price
  }
  return { prices, missing, failed: failures.length }
}

// vr-api refuses a longer description, which only helps whoever reads the request
const CHECK_DESCRIPTION_MAX_LENGTH = 200

// Only reports: nothing in the offer changes, and the result isn't saved (#155)
const checkOffer = async (
  database: Database,
  input: unknown
): Promise<OfferCheckItem[]> => {
  const connection = findConnection(database)
  if (!connection) {
    throw new AppError(
      'Configure o sistema da loja em Configurações para conferir a oferta.'
    )
  }
  const seen = new Set<string>()
  const entries = offerCheckRequestSchema
    .parse(input)
    .flatMap(({ productId, priceInCents }) => {
      if (seen.has(productId)) return []
      seen.add(productId)
      const product = productModel.findById(database, productId)
      return product ? [{ product, priceInCents }] : []
    })
  if (entries.length === 0) return []

  let answer: unknown
  try {
    answer = await postStoreSystemOfferCheck(
      connection,
      entries.map(({ product, priceInCents }) => ({
        description: getProductName(product).slice(
          0,
          CHECK_DESCRIPTION_MAX_LENGTH
        ),
        codes: product.codes,
        priceInCents
      }))
    )
  } catch (error) {
    throw toAppError(error)
  }
  const response = offerCheckResponseSchema.safeParse(answer)
  if (!response.success || response.data.items.length !== entries.length) {
    throw new AppError(FAILURE_MESSAGES.invalid, { cause: response.error })
  }
  const request: OfferCheckRequestItem[] = entries.map(
    ({ product, priceInCents }) => ({
      productId: product.id,
      priceInCents,
      codes: product.codes
    })
  )
  return toOfferCheckItems(request, response.data)
}

export const storeSystemModel = {
  findSettings,
  findStatus,
  save,
  testConnection,
  findPrice,
  refreshPrices,
  checkOffer
}
