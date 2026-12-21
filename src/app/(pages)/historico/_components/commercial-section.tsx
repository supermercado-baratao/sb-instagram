'use client'

import { Download, Music } from 'lucide-react'
import { useId, useTransition } from 'react'
import { toast } from 'sonner'

import { assembleCommercialAction } from '@/app/(pages)/historico/actions'
import { showTrackSetup } from '@/app/components/blocks/voice/voice-setup-toast'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { getVoiceCommercialHref } from '@/app/helpers/generation'
import type { Generation } from '@/models/generation/generation'
import { isAudioBeforeEdit } from '@/models/generation/script-edits'
import {
  getVoiceCommercialDownloadName,
  hasEveryVoiceAudio,
  isVoiceCommercialOutdated
} from '@/models/generation/voice-audio'

const getAssembleLabel = (assembling: boolean, assembled: boolean) => {
  if (assembling) return 'Montando…'
  return assembled ? 'Montar de novo' : 'Montar comercial'
}

type CommercialSectionProps = {
  generation: Generation
  hasTracks: boolean
  // Recording changes the audios the commercial is mixed from
  recording: boolean
}

export const CommercialSection = ({
  generation,
  hasTracks,
  recording
}: CommercialSectionProps) => {
  const id = useId()
  const [assembling, startAssemble] = useTransition()
  const { voiceCommercial } = generation
  const ready = hasEveryVoiceAudio(generation)
  const outdated = isVoiceCommercialOutdated(generation)
  const staleAudio = generation.voiceAudios.some((audio) =>
    isAudioBeforeEdit(generation.scriptEdits, audio)
  )

  const assemble = () => {
    if (!hasTracks) {
      showTrackSetup()
      return
    }
    startAssemble(async () => {
      const result = await assembleCommercialAction({
        generationId: generation.id
      })
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      toast.success(`Comercial da oferta ${generation.number} montado.`)
    })
  }

  const getDescription = () => {
    if (!ready) return 'Gere todos os áudios para montar o comercial.'
    if (staleAudio) {
      return 'Um texto do roteiro mudou depois do áudio. Gere esse áudio de novo para o comercial falar o texto atual.'
    }
    if (outdated) {
      return 'Um áudio foi gerado de novo depois da montagem. Monte de novo para incluí-lo.'
    }
    if (voiceCommercial)
      return `Montado com a trilha ${voiceCommercial.trackName}.`
    return 'A locução sobre a trilha de fundo, pronta para a rádio.'
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="flex flex-col gap-3 border-t border-border pt-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <h3 id={`${id}-heading`} className="font-medium">
            Comercial completo
          </h3>
          <p id={`${id}-description`} className="text-sm text-muted-foreground">
            {getDescription()}
          </p>
        </div>
        <Button
          variant={voiceCommercial && !outdated ? 'outline' : 'default'}
          size="sm"
          disabled={!ready || recording || assembling}
          focusableWhenDisabled
          aria-describedby={`${id}-description`}
          onClick={assemble}
        >
          {assembling ? (
            <Spinner data-icon="inline-start" aria-hidden />
          ) : (
            <Music data-icon="inline-start" aria-hidden />
          )}
          {getAssembleLabel(assembling, voiceCommercial !== null)}
        </Button>
      </div>
      {voiceCommercial && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <audio
            key={voiceCommercial.createdAt}
            controls
            preload="none"
            src={getVoiceCommercialHref(generation, voiceCommercial)}
            aria-label="Comercial completo"
            className="h-10 w-full"
          />
          <a
            href={getVoiceCommercialHref(generation, voiceCommercial)}
            download={getVoiceCommercialDownloadName(generation.number)}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <Download data-icon="inline-start" aria-hidden />
            Baixar comercial (MP3)
          </a>
        </div>
      )}
    </section>
  )
}
