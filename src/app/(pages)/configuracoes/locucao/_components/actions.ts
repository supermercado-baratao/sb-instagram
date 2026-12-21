'use server'

import { revalidatePath } from 'next/cache'

import { GENERATIONS_PATH } from '@/app/helpers/generation'
import {
  PROFILE_SETTINGS_PATH,
  VOICE_SETTINGS_PATH
} from '@/app/helpers/navigation'
import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import { trackModel } from '@/models/track/model'
import type { BackgroundTrack } from '@/models/track/track'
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

export const updateTrackAction = async (
  input: unknown
): Promise<ActionError | { status: 'saved'; track: BackgroundTrack }> =>
  runAction(
    {
      fallback: 'Não foi possível salvar a trilha. Tente de novo.',
      invalid: 'Confira o nome e o início da voz.'
    },
    () => {
      const track = trackModel.update(database, input)
      revalidatePath(VOICE_SETTINGS_PATH)
      return { status: 'saved' as const, track }
    }
  )

export const removeTrackAction = async (
  id: unknown
): Promise<ActionError | { status: 'removed' }> =>
  runAction(
    { fallback: 'Não foi possível excluir a trilha. Tente de novo.' },
    async () => {
      await trackModel.remove(database, id)
      revalidatePath(VOICE_SETTINGS_PATH)
      return { status: 'removed' as const }
    }
  )
