'use server'

import { revalidatePath } from 'next/cache'

import { SIGN_SETTINGS_PATH, SIGNS_PATH } from '@/app/helpers/navigation'
import {
  type ActionError,
  runSaveAction,
  type SaveConflict
} from '@/entry/action'
import { database } from '@/infra/database/client'
import type { SaveVersion } from '@/models/save-version/save-version'
import { signModel } from '@/models/sign/model'
import type { SignSettings } from '@/models/sign/settings'

export type SaveSignSettingsResult =
  | ActionError
  | SaveConflict
  | { status: 'saved'; settings: SignSettings; version: SaveVersion }

export const saveSignSettingsAction = async (
  content: unknown,
  version: unknown
): Promise<SaveSignSettingsResult> =>
  runSaveAction(
    {
      fallback: 'Não foi possível salvar as placas. Tente de novo.',
      invalid:
        'Não foi possível salvar as placas. Recarregue a página e tente de novo.'
    },
    () => {
      const saved = signModel.saveSettings(database, content, version)
      // The sign list reads the sizes and colors, and a page keeps its old content for the
      // browser's Back button
      revalidatePath(SIGN_SETTINGS_PATH)
      revalidatePath(SIGNS_PATH)
      return { status: 'saved' as const, ...saved }
    }
  )
