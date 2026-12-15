'use server'

import { revalidatePath } from 'next/cache'

import { OFFER_PATH, STORE_SYSTEM_PATH } from '@/app/helpers/navigation'
import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import {
  storeSystemModel,
  type StoreSystemSettings
} from '@/models/store-system/model'

export type SaveStoreSystemResult =
  ActionError | { status: 'saved'; settings: StoreSystemSettings | undefined }

export const saveStoreSystemAction = async (
  input: unknown
): Promise<SaveStoreSystemResult> =>
  runAction({ fallback: 'Não foi possível salvar. Tente de novo.' }, () => {
    const settings = storeSystemModel.save(database, input)
    revalidatePath(STORE_SYSTEM_PATH)
    // The offer editor shows "Atualizar preços" only with the store system on
    revalidatePath(OFFER_PATH)
    return { status: 'saved' as const, settings }
  })

// Tests what the form holds, saved or not, so the store checks the address before saving it
export const testStoreSystemAction = async (
  input: unknown
): Promise<ActionError | { status: 'connected' }> =>
  runAction(
    { fallback: 'Não foi possível testar a conexão. Tente de novo.' },
    async () => {
      await storeSystemModel.testConnection(database, input)
      return { status: 'connected' as const }
    }
  )
