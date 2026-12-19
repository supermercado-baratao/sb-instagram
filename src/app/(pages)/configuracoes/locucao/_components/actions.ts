'use server'

import { revalidatePath } from 'next/cache'

import { GENERATIONS_PATH } from '@/app/helpers/generation'
import {
  PROFILE_SETTINGS_PATH,
  VOICE_SETTINGS_PATH
} from '@/app/helpers/navigation'
import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import { voiceModel } from '@/models/voice/model'
import type { VoiceSettings } from '@/models/voice/voice'

export const saveVoiceSettingsAction = async (
  input: unknown
): Promise<ActionError | { status: 'saved'; settings: VoiceSettings }> =>
  runAction({ fallback: 'Não foi possível salvar. Tente de novo.' }, () => {
    const settings = voiceModel.save(database, input)
    revalidatePath(VOICE_SETTINGS_PATH)
    // Both show the store's voice, and the recording only with a key saved
    revalidatePath(PROFILE_SETTINGS_PATH)
    revalidatePath(GENERATIONS_PATH)
    return { status: 'saved' as const, settings }
  })
