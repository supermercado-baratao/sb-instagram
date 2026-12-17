'use server'

import { revalidatePath } from 'next/cache'

import { SIGNS_PATH } from '@/app/helpers/navigation'
import {
  type ActionError,
  runAction,
  runSaveAction,
  type SaveConflict
} from '@/entry/action'
import { database } from '@/infra/database/client'
import type { OfferItem } from '@/models/offer/offer'
import { productModel, type SlotLookupResult } from '@/models/product/model'
import type { SaveVersion } from '@/models/save-version/save-version'
import { signModel, type SignPrice } from '@/models/sign/model'
import type { SignList } from '@/models/sign/sign-list'

export const lookupSignProduct = async (
  rawCode: string
): Promise<SlotLookupResult | ActionError> =>
  runAction(
    { fallback: 'Não foi possível buscar o produto. Tente de novo.' },
    // A sign points to the product by id, so a catalog product is saved first, like in an offer slot
    () => productModel.lookupForSlot(database, rawCode)
  )

export type SignPriceResult =
  ActionError | { status: 'found'; price: SignPrice } | { status: 'missing' }

// The sign is already in the list, so a slow or absent store system never holds the next scan
export const findSignPriceAction = async (
  productId: string
): Promise<SignPriceResult> =>
  runAction(
    { fallback: 'Não foi possível buscar o preço no sistema da loja.' },
    async () => {
      const price = await signModel.findPrice(database, productId)
      return price
        ? { status: 'found' as const, price }
        : { status: 'missing' as const }
    }
  )

export type OfferSignItemsResult =
  ActionError | { status: 'found'; items: OfferItem[] }

// The saved offer, since the signs must match what goes out to the public
export const listOfferSignItemsAction =
  async (): Promise<OfferSignItemsResult> =>
    runAction(
      { fallback: 'Não foi possível ler a oferta. Tente de novo.' },
      () => ({
        status: 'found' as const,
        items: signModel.listOfferItems(database)
      })
    )

export type SaveSignListResult =
  | ActionError
  | SaveConflict
  | { status: 'saved'; list: SignList; version: SaveVersion }

export const saveSignListAction = async (
  list: unknown,
  version: unknown
): Promise<SaveSignListResult> =>
  runSaveAction(
    {
      fallback: 'Não foi possível salvar as placas. Tente de novo.',
      invalid:
        'Não foi possível salvar as placas. Recarregue a página e tente de novo.'
    },
    () => {
      const saved = signModel.save(database, list, version)
      // A page keeps its old content for the browser's Back button, and saving that again would
      // undo this
      revalidatePath(SIGNS_PATH)
      return { status: 'saved' as const, ...saved }
    }
  )
