'use server'

import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import { voiceModel } from '@/models/voice/model'
import type { VoiceOptions } from '@/models/voice/voice'

// Read through the server, so the key never reaches the browser
export const loadVoiceOptionsAction = async (
  input: unknown
): Promise<ActionError | { status: 'loaded'; options: VoiceOptions }> =>
  runAction(
    { fallback: 'Não foi possível carregar as vozes. Tente de novo.' },
    async () => ({
      status: 'loaded' as const,
      options: await voiceModel.listOptions(database, input)
    })
  )
