'use client'

import { useEffect, useState } from 'react'

import { loadVoiceOptionsAction } from '@/app/components/blocks/voice/actions'
import type { VoiceOptions } from '@/models/voice/voice'

export type VoiceOptionsState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; options: VoiceOptions }

const SAVED_KEY = { apiKey: '', removeApiKey: false }

const FAILED = {
  status: 'error' as const,
  message: 'Não foi possível carregar as vozes. Tente de novo.'
}

const loadOptions = async (
  connection: typeof SAVED_KEY
): Promise<VoiceOptionsState> => {
  try {
    const result = await loadVoiceOptionsAction(connection)
    return result.status === 'loaded'
      ? { status: 'ready', options: result.options }
      : result
  } catch {
    return FAILED
  }
}

// The account's voices and models, asked to the service once `enabled`, since each answer takes a
// trip outside the store
export const useVoiceOptions = (enabled: boolean) => {
  const [state, setState] = useState<VoiceOptionsState>({ status: 'idle' })
  const { status } = state

  useEffect(() => {
    if (!enabled || status !== 'idle') return
    let ignored = false
    const load = async () => {
      const next = await loadOptions(SAVED_KEY)
      if (!ignored) setState(next)
    }
    void load()
    return () => {
      ignored = true
    }
  }, [enabled, status])

  return {
    state:
      enabled && status === 'idle' ? { status: 'loading' as const } : state,
    // Asks again with the saved key, once `enabled`, after the key changed
    reset: () => setState({ status: 'idle' }),
    load: async (connection = SAVED_KEY) => {
      setState({ status: 'loading' })
      const next = await loadOptions(connection)
      setState(next)
      return next
    }
  }
}
