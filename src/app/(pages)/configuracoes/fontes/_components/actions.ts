'use server'

import { revalidatePath } from 'next/cache'

import { FONTS_SETTINGS_PATH, SIGNS_PATH } from '@/app/helpers/navigation'
import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import type { StoreFont } from '@/models/font/font'
import { fontModel } from '@/models/font/model'

// The signs page lists the fonts in its profiles and draws its signs with them
const revalidateFonts = () => {
  revalidatePath(FONTS_SETTINGS_PATH)
  revalidatePath(SIGNS_PATH)
}

export const uploadFontAction = async (
  formData: FormData
): Promise<ActionError | { status: 'saved'; font: StoreFont }> =>
  runAction(
    { fallback: 'Não foi possível enviar a fonte. Tente de novo.' },
    async () => {
      const font = await fontModel.upload(database, formData.get('font'))
      revalidateFonts()
      return { status: 'saved' as const, font }
    }
  )

export const removeFontAction = async (
  id: unknown
): Promise<ActionError | { status: 'removed' }> =>
  runAction(
    { fallback: 'Não foi possível excluir a fonte. Tente de novo.' },
    async () => {
      await fontModel.remove(database, id)
      revalidateFonts()
      return { status: 'removed' as const }
    }
  )
