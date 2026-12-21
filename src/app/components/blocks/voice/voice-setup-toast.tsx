'use client'

import { showSettingsToast } from '@/app/components/blocks/settings-toast'
import { VOICE_SETTINGS_PATH } from '@/app/helpers/navigation'

export const showVoiceSetup = () =>
  showSettingsToast({
    kind: 'warning',
    message: 'Falta a chave da ElevenLabs, o serviço que grava a voz.',
    href: VOICE_SETTINGS_PATH
  })

export const showTrackSetup = () =>
  showSettingsToast({
    kind: 'warning',
    message:
      'Falta uma trilha de fundo, a música que toca sob a locução no comercial.',
    href: VOICE_SETTINGS_PATH
  })
