'use server'

import { revalidatePath } from 'next/cache'

import { OFFER_PATH, RADIO_AD_PATH } from '@/app/helpers/navigation'
import {
  type ActionError,
  runAction,
  runSaveAction,
  type SaveConflict
} from '@/entry/action'
import { database } from '@/infra/database/client'
import { generationModel } from '@/models/generation/model'
import { offerModel } from '@/models/offer/model'
import type { OfferBackupSummary, OfferContent } from '@/models/offer/offer'
import {
  productModel,
  type SlotLookupResult as ProductSlotLookup
} from '@/models/product/model'
import type { SaveVersion } from '@/models/save-version/save-version'
import {
  type PriceRefresh,
  storeSystemModel
} from '@/models/store-system/model'
import type { OfferCheckItem } from '@/models/store-system/store-system'

export type SlotLookupResult = ProductSlotLookup | ActionError

export type SaveOfferResult =
  | ActionError
  | SaveConflict
  | {
      status: 'saved'
      version: SaveVersion
      backup: OfferBackupSummary | undefined
    }

export type RestoreOfferResult =
  | {
      status: 'restored'
      content: OfferContent
      version: SaveVersion
      backup: OfferBackupSummary | undefined
      missingProductCount: number
    }
  | { status: 'error'; message: string }

export type GenerateOfferResult =
  { status: 'generated'; number: number } | { status: 'error'; message: string }

export const lookupSlotProduct = async (
  rawCode: string
): Promise<SlotLookupResult> =>
  runAction(
    { fallback: 'Não foi possível buscar o produto. Tente de novo.' },
    () => productModel.lookupForSlot(database, rawCode)
  )

export type StorePriceResult =
  | ActionError
  | { status: 'found'; priceInCents: number }
  | { status: 'missing' }

// The product is already in the slot, so this only fills its price (#154)
export const findStorePriceAction = async (
  productId: string
): Promise<StorePriceResult> =>
  runAction(
    { fallback: 'Não foi possível buscar o preço no sistema da loja.' },
    async () => {
      const priceInCents = await storeSystemModel.findPrice(database, productId)
      return priceInCents === undefined
        ? { status: 'missing' as const }
        : { status: 'found' as const, priceInCents }
    }
  )

export const refreshStorePricesAction = async (
  productIds: string[]
): Promise<({ status: 'refreshed' } & PriceRefresh) | ActionError> =>
  runAction(
    { fallback: 'Não foi possível atualizar os preços. Tente de novo.' },
    async () => ({
      status: 'refreshed' as const,
      ...(await storeSystemModel.refreshPrices(database, productIds))
    })
  )

export const checkOfferAction = async (
  items: { productId: string; priceInCents: number }[]
): Promise<ActionError | { status: 'checked'; items: OfferCheckItem[] }> =>
  runAction(
    { fallback: 'Não foi possível conferir a oferta. Tente de novo.' },
    async () => ({
      status: 'checked' as const,
      items: await storeSystemModel.checkOffer(database, items)
    })
  )

export const saveOfferAction = async (
  content: unknown,
  version: unknown
): Promise<SaveOfferResult> =>
  runSaveAction(
    {
      // The editor only places saved products, so this is one deleted meanwhile (items' foreign key)
      fallback: 'Não foi possível salvar. Algum produto não está cadastrado.',
      invalid: 'Confira os dados da oferta e tente de novo.'
    },
    () => {
      const saved = offerModel.save(database, content, version)
      // A page keeps its old content for the browser's Back button, and saving that again would
      // undo this. The radio ad previews the saved offer, so it changes too
      revalidatePath(OFFER_PATH)
      revalidatePath(RADIO_AD_PATH)
      return {
        status: 'saved' as const,
        version: saved,
        backup: offerModel.findBackup(database)
      }
    }
  )

export const restoreOfferAction = async (): Promise<RestoreOfferResult> =>
  runAction(
    { fallback: 'Não foi possível voltar à versão anterior. Tente de novo.' },
    () => {
      const { content, version, missingProductCount } =
        offerModel.restoreBackup(database)
      revalidatePath(OFFER_PATH)
      revalidatePath(RADIO_AD_PATH)
      return {
        status: 'restored' as const,
        content,
        version,
        backup: offerModel.findBackup(database),
        missingProductCount
      }
    }
  )

export const generateOfferAction = async (): Promise<GenerateOfferResult> =>
  runAction(
    { fallback: 'Não foi possível gerar a oferta. Tente de novo.' },
    async () => {
      const generation = await generationModel.create(database)
      return { status: 'generated' as const, number: generation.number }
    }
  )
