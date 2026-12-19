'use client'

import { AudioLines, Download, Info, RefreshCw } from 'lucide-react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { generateVoiceAudioAction } from '@/app/(pages)/historico/actions'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import {
  Alert,
  AlertDescription,
  AlertTitle
} from '@/app/components/ui/shadcn/alert'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/app/components/ui/shadcn/dialog'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { getGenerationHref, getVoiceAudioHref } from '@/app/helpers/generation'
import { VOICE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { useUserProfiles } from '@/app/hooks/use-user-profiles'
import { useVoiceOptions } from '@/app/hooks/use-voice-options'
import type { Generation } from '@/models/generation/generation'
import {
  getVoiceBlockLabel,
  listVoiceBlocks,
  type VoiceAudio,
  type VoiceBlock,
  WHOLE_SCRIPT_BLOCK
} from '@/models/generation/voice-audio'
import {
  countCharacters,
  resolveVoicePreference,
  type VoicePreference,
  type VoiceSettings
} from '@/models/voice/voice'

import { RecordVoiceDialog, type VoiceChoice } from './record-voice-dialog'

type RecordRequest = {
  blocks: VoiceBlock[]
  replaces: boolean
  initialChoice: VoicePreference
}

type Progress = { block: number; position: number; count: number }

const toChoice = (audio: VoiceAudio): VoicePreference => ({
  voice: { id: audio.voiceId, name: audio.voiceName },
  modelId: audio.modelId
})

const RecordIcon = ({
  recording,
  again
}: {
  recording: boolean
  again: boolean
}) => {
  if (recording) return <Spinner data-icon="inline-start" aria-hidden />
  const Icon = again ? RefreshCw : AudioLines
  return <Icon data-icon="inline-start" aria-hidden />
}

const getRecordAllLabel = (missingCount: number, audioCount: number) => {
  if (missingCount === 0) return 'Todos os áudios gerados'
  return audioCount > 0 ? 'Gerar os que faltam' : 'Gerar áudios'
}

type VoiceAudioDialogProps = {
  generation: Generation
  voiceSettings: VoiceSettings
  open: boolean
  onOpenChange: (open: boolean) => void
  finalFocus: RefObject<HTMLElement | null>
}

export const VoiceAudioDialog = ({
  generation,
  voiceSettings,
  open,
  onOpenChange,
  finalFocus
}: VoiceAudioDialogProps) => {
  const profiles = useUserProfiles()
  const [request, setRequest] = useState<RecordRequest>()
  const [requestOpen, setRequestOpen] = useState(false)
  // Remounts the form each time it opens, so it starts from the block's own voice
  const [opening, setOpening] = useState(0)
  const [progress, setProgress] = useState<Progress>()
  const [status, setStatus] = useState('')
  const options = useVoiceOptions(open && voiceSettings.hasApiKey)
  const left = useRef(false)

  // Leaving the page stops before the next block, which nobody would see being charged
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
    }
  }, [])

  const { voiceAudios } = generation
  const blocks = listVoiceBlocks(generation.radioScript)
  const audios = new Map(voiceAudios.map((audio) => [audio.block, audio]))
  const missing = blocks.filter(({ block }) => !audios.has(block))
  const latest = voiceAudios.toSorted(
    (first, second) => second.createdAt - first.createdAt
  )[0]

  // An ad already started keeps its voice, whoever goes on with it, so two voices never mix by
  // mistake
  const getInitialChoice = (audio: VoiceAudio | undefined): VoicePreference =>
    audio
      ? toChoice(audio)
      : resolveVoicePreference(profiles.current, voiceSettings)

  const getModelName = (modelId: string) =>
    (options.state.status === 'ready' &&
      options.state.options.models.find(({ id }) => id === modelId)?.name) ||
    modelId

  const ask = (next: RecordRequest) => {
    setRequest(next)
    setRequestOpen(true)
    setOpening((count) => count + 1)
  }

  const record = async (targets: VoiceBlock[], choice: VoiceChoice) => {
    setRequestOpen(false)
    toast.dismiss()
    for (const [index, { block }] of targets.entries()) {
      setProgress({ block, position: index + 1, count: targets.length })
      setStatus(
        `Gerando ${getVoiceBlockLabel(block)}, ${index + 1} de ${targets.length}.`
      )
      let message: string | undefined
      try {
        const result = await generateVoiceAudioAction({
          generationId: generation.id,
          block,
          ...choice
        })
        if (result.status === 'error') message = result.message
      } catch {
        message =
          'A conexão com o app caiu. Recarregue a página para ver se o áudio ficou pronto antes de gerar de novo.'
      }
      if (left.current) return
      // The next blocks would most likely fail the same way
      if (message) {
        setProgress(undefined)
        setStatus('')
        toast.error(`${getVoiceBlockLabel(block)}: ${message}`, {
          duration: Infinity
        })
        return
      }
    }
    setProgress(undefined)
    setStatus('')
    toast.success(
      targets.length === 1
        ? `Áudio pronto: ${getVoiceBlockLabel(targets[0].block)} da oferta ${generation.number}.`
        : `${targets.length} áudios prontos da oferta ${generation.number}.`
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={finalFocus}
        className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>
            Áudio da locução da oferta {generation.number}
          </DialogTitle>
          <DialogDescription>
            {blocks.some(({ block }) => block !== WHOLE_SCRIPT_BLOCK)
              ? 'Um áudio por arte, para ouvir e gerar de novo só o que precisar.'
              : 'Esta oferta guarda o roteiro inteiro, num áudio só. As novas têm um áudio por arte.'}
            {progress &&
              ' Pode fechar esta janela enquanto os áudios são gerados, mas continue em Ofertas geradas.'}
          </DialogDescription>
          {!voiceSettings.hasApiKey && (
            <Alert>
              <Info aria-hidden />
              <AlertTitle>Falta a chave da ElevenLabs</AlertTitle>
              <AlertDescription>
                <p>
                  Sem ela, dá para ouvir e baixar os áudios prontos, mas não
                  gerar outros.{' '}
                  <GuardedLink href={VOICE_SETTINGS_PATH}>
                    Abrir configurações
                  </GuardedLink>
                </p>
              </AlertDescription>
            </Alert>
          )}
        </DialogHeader>
        {/* The margin keeps the focus rings inside the scroll box, which would clip them */}
        <ul className="-mx-1 divide-y divide-border overflow-y-auto px-1">
          {blocks.map((item) => {
            const { block, text } = item
            const audio = audios.get(block)
            const label = getVoiceBlockLabel(block)
            const recording = progress?.block === block
            const action = audio ? 'Gerar de novo' : 'Gerar'
            return (
              <li key={block} className="flex flex-col gap-3 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <h3 className="font-medium">{label}</h3>
                    <p className="text-sm text-muted-foreground">
                      {audio
                        ? `${audio.voiceName} · ${getModelName(audio.modelId)}`
                        : 'Sem áudio'}
                      {` · ${countCharacters(text).toLocaleString('pt-BR')} caracteres`}
                    </p>
                  </div>
                  {voiceSettings.hasApiKey && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={progress !== undefined}
                      focusableWhenDisabled
                      aria-label={`${recording ? 'Gerando' : action}: ${label}`}
                      onClick={() =>
                        ask({
                          blocks: [item],
                          replaces: audio !== undefined,
                          initialChoice: getInitialChoice(audio ?? latest)
                        })
                      }
                    >
                      <RecordIcon
                        recording={recording}
                        again={audio !== undefined}
                      />
                      {recording ? 'Gerando…' : action}
                    </Button>
                  )}
                </div>
                {audio && (
                  // The text it speaks is right below
                  <audio
                    key={audio.createdAt}
                    controls
                    preload="none"
                    src={getVoiceAudioHref(generation, audio)}
                    aria-label={`Áudio: ${label}`}
                    className="h-10 w-full"
                  />
                )}
                <details className="text-sm">
                  <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground">
                    Ver texto<span className="sr-only">: {label}</span>
                  </summary>
                  <p className="mt-2 whitespace-pre-wrap">{text}</p>
                </details>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          {voiceAudios.length > 0 && (
            <a
              href={getGenerationHref(generation, 'locucao.zip')}
              download
              className={buttonVariants({ variant: 'outline' })}
            >
              <Download data-icon="inline-start" aria-hidden />
              Baixar áudios (ZIP)
            </a>
          )}
          {voiceSettings.hasApiKey && (
            <Button
              disabled={progress !== undefined || missing.length === 0}
              focusableWhenDisabled
              onClick={() =>
                ask({
                  blocks: missing,
                  replaces: false,
                  initialChoice: getInitialChoice(latest)
                })
              }
            >
              {progress ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <AudioLines data-icon="inline-start" aria-hidden />
              )}
              {progress
                ? `Gerando ${progress.position} de ${progress.count}…`
                : getRecordAllLabel(missing.length, voiceAudios.length)}
            </Button>
          )}
        </DialogFooter>
        <p role="status" className="sr-only">
          {status}
        </p>
        {request && (
          <RecordVoiceDialog
            key={opening}
            open={requestOpen}
            onOpenChange={setRequestOpen}
            blocks={request.blocks}
            replaces={request.replaces}
            initialChoice={request.initialChoice}
            options={options}
            onRecord={(choice) => void record(request.blocks, choice)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
