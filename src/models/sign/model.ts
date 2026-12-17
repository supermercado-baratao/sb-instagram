import 'server-only'

import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import { signRenderer } from '@/infra/poster-renderer'
import { offerModel } from '@/models/offer/model'
import { findProductPrice } from '@/models/offer/offer'
import { productModel } from '@/models/product/model'
import { saveVersionModel } from '@/models/save-version/model'
import type { SaveVersion } from '@/models/save-version/save-version'
import { storeSystemModel } from '@/models/store-system/model'
import { signRepo } from '@/repositories/sign-repo'

import { signListSchema, storedSignListSchema } from './schema'
import {
  findSignWithoutPrice,
  getOfferSignItems,
  type SignList,
  type SignPriceSource
} from './sign-list'

// A sign whose product was deleted drops, like an offer slot restored from a backup
const findCurrent = (database: Database): SignList | undefined => {
  const row = signRepo.findCurrent(database)
  const stored = row && storedSignListSchema.safeParse(row.content).data
  if (!stored) return
  const ids = [...new Set(stored.signs.map(({ productId }) => productId))]
  const products = new Map(
    productModel
      .listByIds(database, ids)
      .map((product) => [product.id, product])
  )
  return {
    templateId: stored.templateId,
    combineSizes: stored.combineSizes,
    signs: stored.signs.flatMap(({ productId, ...sign }) => {
      const product = products.get(productId)
      return product ? [{ product, ...sign }] : []
    })
  }
}

const findVersion = (database: Database): SaveVersion =>
  saveVersionModel.toVersion(signRepo.findCurrent(database)?.updatedAt)

// Refuses a save made from a list another save already replaced (#169)
const save = (
  database: Database,
  input: unknown,
  version: unknown
): { list: SignList; version: SaveVersion } => {
  const list = signListSchema.parse(input)
  const updatedAt = database.transaction((transaction) => {
    const savedAt = signRepo.findCurrent(transaction)?.updatedAt
    saveVersionModel.check(savedAt, version)
    const next = saveVersionModel.next(savedAt)
    signRepo.write(transaction, list, next)
    return next
  })
  return {
    list: findCurrent(database) ?? { ...list, signs: [] },
    version: updatedAt.getTime()
  }
}

export type SignPrice = { priceInCents: number; source: SignPriceSource }

// The offer's price wins, since the sign must match what the store is advertising; only then the
// store system's price of the day, which may be slow or down (#154)
const findPrice = async (
  database: Database,
  productId: unknown
): Promise<SignPrice | undefined> => {
  const product = productModel.findById(database, String(productId))
  if (!product) throw new AppError('Produto não encontrado.')
  const offer = offerModel.findCurrent(database)
  const offerPrice = offer ? findProductPrice(offer.pages, product.id) : 0
  if (offerPrice > 0) return { priceInCents: offerPrice, source: 'offer' }
  const storePrice = await storeSystemModel.findPrice(database, product.id)
  return storePrice === undefined
    ? undefined
    : { priceInCents: storePrice, source: 'store-system' }
}

const listOfferItems = (database: Database) => {
  const offer = offerModel.findCurrent(database)
  return offer ? getOfferSignItems(offer.pages) : []
}

const renderPdf = async (database: Database) => {
  const list = findCurrent(database)
  if (!list || list.signs.length === 0) {
    throw new AppError('Nenhuma placa salva para imprimir.')
  }
  if (findSignWithoutPrice(list.signs) !== -1) {
    throw new AppError('Há placa sem preço. Digite o preço e salve.')
  }
  return signRenderer.renderPdf()
}

export const signModel = {
  findCurrent,
  findVersion,
  save,
  findPrice,
  listOfferItems,
  renderPdf
}
