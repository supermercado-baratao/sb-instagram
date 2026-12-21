'use client'

import { Mic } from 'lucide-react'

import { showSettingsToast } from '@/app/components/blocks/settings-toast'
import { showVoiceSetup } from '@/app/components/blocks/voice/voice-setup-toast'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import { getGenerationVoiceHref } from '@/app/helpers/generation'
import { OFFER_PATH } from '@/app/helpers/navigation'

export type VoiceGeneration = {
  id: number
  number: number
  hasAudio: boolean
}

type VoiceShortcutProps = {
  // The last generation with a script, since only a generated offer is recorded
  generation: VoiceGeneration | undefined
  hasApiKey: boolean
}

// Stays on screen when something is missing and says what, so the store learns it exists (#182)
export const VoiceShortcut = ({
  generation,
  hasApiKey
}: VoiceShortcutProps) => {
  const label = generation
    ? `Áudio da oferta ${generation.number}`
    : 'Gerar áudio'

  // The script dialog says what is missing to record, and still edits and copies the script
  if (generation) {
    return (
      <GuardedLink
        href={getGenerationVoiceHref(generation)}
        className={buttonVariants({ variant: 'outline' })}
      >
        <Mic data-icon="inline-start" aria-hidden />
        {label}
      </GuardedLink>
    )
  }

  const explain = () => {
    if (!hasApiKey) {
      showVoiceSetup()
      return
    }
    showSettingsToast({
      kind: 'warning',
      message:
        'O áudio é gravado a partir de uma oferta gerada. Salve a oferta, clique em Gerar oferta e volte aqui.',
      href: OFFER_PATH,
      label: 'Abrir oferta'
    })
  }

  return (
    <Button variant="outline" onClick={explain}>
      <Mic data-icon="inline-start" aria-hidden />
      {label}
    </Button>
  )
}
