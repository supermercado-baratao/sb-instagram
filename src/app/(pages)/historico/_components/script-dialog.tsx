'use client'

import { cn } from 'cn'
import { AudioLines, CircleAlert, Copy, Download } from 'lucide-react'
import {
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition
} from 'react'
import { toast } from 'sonner'

import {
  generateVoiceAudioAction,
  saveScriptEditAction
} from '@/app/(pages)/historico/actions'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { Alert, AlertDescription } from '@/app/components/ui/shadcn/alert'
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
import { copyText } from '@/app/helpers/clipboard'
import { getGenerationHref } from '@/app/helpers/generation'
import { RADIO_AD_PATH, VOICE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { useGuardedDialog } from '@/app/hooks/use-guarded-dialog'
import { useUserProfiles } from '@/app/hooks/use-user-profiles'
import { useVoiceOptions } from '@/app/hooks/use-voice-options'
import type { Generation } from '@/models/generation/generation'
import {
  getGenerationScript,
  getOriginalBlockText,
  isAudioBeforeEdit,
  isBlockEdited
} from '@/models/generation/script-edits'
import {
  getVoiceBlockLabel,
  listVoiceBlocks,
  type VoiceAudio,
  type VoiceBlock
} from '@/models/generation/voice-audio'
import {
  getRadioScriptMarkdown,
  getRadioScriptWarning
} from '@/models/radio-ad/radio-script'
import {
  resolveVoicePreference,
  type VoicePreference,
  type VoiceSettings
} from '@/models/voice/voice'

import { CommercialSection } from './commercial-section'
import { RecordVoiceDialog, type VoiceChoice } from './record-voice-dialog'
import { ScriptBlock } from './script-block'

type RecordRequest = {
  blocks: VoiceBlock[]
  replaces: boolean
  initialChoice: VoicePreference
}

type Progress = { block: number; position: number; count: number }

type Editing = { block: number; draft: string; error?: string }

const toChoice = (audio: VoiceAudio): VoicePreference => ({
  voice: { id: audio.voiceId, name: audio.voiceName },
  modelId: audio.modelId
})

const getRecordAllLabel = (missingCount: number, audioCount: number) => {
  if (missingCount === 0) return 'Todos os áudios gerados'
  return audioCount > 0 ? 'Gerar os que faltam' : 'Gerar áudios'
}

type ScriptDialogProps = {
  generation: Generation
  voiceSettings: VoiceSettings
  hasTracks: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  finalFocus: RefObject<HTMLElement | null>
}

// The script and its audios in one place (#188), so a block is fixed and recorded again together
export const ScriptDialog = ({
  generation,
  voiceSettings,
  hasTracks,
  open,
  onOpenChange,
  finalFocus
}: ScriptDialogProps) => {
  const id = useId()
  const profiles = useUserProfiles()
  const [request, setRequest] = useState<RecordRequest>()
  const [requestOpen, setRequestOpen] = useState(false)
  // Remounts the form each time it opens, so it starts from the block's own voice
  const [opening, setOpening] = useState(0)
  const [progress, setProgress] = useState<Progress>()
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<Editing>()
  const [saving, startSave] = useTransition()
  const options = useVoiceOptions(open && voiceSettings.hasApiKey)
  const left = useRef(false)
  // The edit button comes back once the block leaves the form, so the focus waits for it
  const focusBlock = useRef<number>(undefined)

  // Leaving the page stops before the next block, which nobody would see being charged
  useEffect(() => {
    left.current = false
    return () => {
      left.current = true
    }
  }, [])

  const getEditButtonId = (block: number) => `${id}-edit-${block}`

  useEffect(() => {
    if (editing !== undefined || focusBlock.current === undefined) return
    document
      .querySelector<HTMLElement>(
        `#${CSS.escape(getEditButtonId(focusBlock.current))}`
      )
      ?.focus()
    focusBlock.current = undefined
  })

  const { voiceAudios, scriptEdits, radioScript } = generation
  const script = getGenerationScript(generation)
  const warning = radioScript ? getRadioScriptWarning(radioScript) : undefined
  const blocks = listVoiceBlocks(script)
  const audios = new Map(voiceAudios.map((audio) => [audio.block, audio]))
  const missing = blocks.filter(({ block }) => !audios.has(block))
  const latest = voiceAudios.toSorted(
    (first, second) => second.createdAt - first.createdAt
  )[0]
  const editedText = blocks.find(({ block }) => block === editing?.block)?.text
  const dirty = editing !== undefined && editing.draft !== editedText
  const showVoice = voiceSettings.hasApiKey || voiceAudios.length > 0

  const guarded = useGuardedDialog({
    open,
    dirty,
    onOpenChange: (isOpen) => {
      if (!isOpen) setEditing(undefined)
      onOpenChange(isOpen)
    }
  })

  // An ad already started keeps its voice, whoever goes on with it, so two voices never mix by
  // mistake
  const getInitialChoice = (audio: VoiceAudio | undefined): VoicePreference =>
    audio
      ? toChoice(audio)
      : resolveVoicePreference(profiles.current, voiceSettings)

  const getModelName = (modelId: string) =>
    options.state.status === 'ready'
      ? options.state.options.models.find((model) => model.id === modelId)?.name
      : undefined

  const ask = (next: RecordRequest) => {
    setRequest(next)
    setRequestOpen(true)
    setOpening((count) => count + 1)
  }

  const saveText = (block: number, text: string, message: string) =>
    startSave(async () => {
      const result = await saveScriptEditAction({
        generationId: generation.id,
        block,
        text
      })
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      focusBlock.current = block
      setEditing(undefined)
      toast.success(message)
    })

  const save = ({ block, text }: VoiceBlock) => {
    if (!editing || !radioScript) return
    const draft = editing.draft.trim()
    if (draft === '') {
      setEditing({
        ...editing,
        error:
          'Escreva o texto. Para voltar ao texto gerado com a oferta, use Restaurar original.'
      })
      return
    }
    const label = getVoiceBlockLabel(block)
    if (draft === text.trim()) {
      focusBlock.current = block
      setEditing(undefined)
      toast.dismiss()
      toast.info(`O texto não mudou: ${label}.`)
      return
    }
    saveText(
      block,
      draft,
      draft === getOriginalBlockText(radioScript, block).trim()
        ? `Texto original restaurado: ${label}.`
        : `Texto salvo: ${label}.`
    )
  }

  const copy = async () => {
    if (!script) return
    toast.dismiss()
    if (await copyText(getRadioScriptMarkdown(script))) {
      toast.success('Roteiro da locução copiado.')
    } else {
      toast.error('Não foi possível copiar. Baixe o arquivo.', {
        duration: Infinity
      })
    }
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

  const busy = progress !== undefined || editing !== undefined || saving

  return (
    <Dialog open={open} onOpenChange={guarded.onOpenChange}>
      <DialogContent
        finalFocus={finalFocus}
        className={cn(
          'max-h-[calc(100dvh-2rem)] sm:max-w-2xl',
          showVoice
            ? 'grid-rows-[auto_minmax(0,1fr)_auto_auto]'
            : 'grid-rows-[auto_minmax(0,1fr)_auto]'
        )}
      >
        <DialogHeader>
          <DialogTitle>
            Roteiro da locução da oferta {generation.number}
          </DialogTitle>
          <DialogDescription>
            O texto para o serviço de voz, uma parte por arte. Edite uma arte
            para corrigir o texto antes de gerar o áudio.
            {progress &&
              ' Pode fechar esta janela enquanto os áudios são gerados, mas continue em Ofertas geradas.'}
          </DialogDescription>
          {/* Shown with the dialog, not changed while it is open, so it isn't a live region */}
          {warning && (
            <Alert role={undefined}>
              <CircleAlert aria-hidden />
              <AlertDescription>
                {warning}{' '}
                <GuardedLink
                  href={RADIO_AD_PATH}
                  className="rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground"
                >
                  Ajustar locução
                </GuardedLink>
              </AlertDescription>
            </Alert>
          )}
        </DialogHeader>
        {/* The margin keeps the focus rings inside the scroll box, which would clip them */}
        <ul
          aria-label="Roteiro da locução"
          className="-mx-1 divide-y divide-border overflow-y-auto px-1"
        >
          {blocks.map((item) => {
            const audio = audios.get(item.block)
            return (
              <ScriptBlock
                key={item.block}
                generation={generation}
                item={item}
                audio={audio}
                edited={isBlockEdited(scriptEdits, item.block)}
                stale={
                  audio !== undefined && isAudioBeforeEdit(scriptEdits, audio)
                }
                modelName={audio && getModelName(audio.modelId)}
                draft={
                  editing?.block === item.block ? editing.draft : undefined
                }
                draftError={
                  editing?.block === item.block ? editing.error : undefined
                }
                saving={saving}
                canRecord={voiceSettings.hasApiKey}
                recording={progress?.block === item.block}
                busy={busy}
                editButtonId={getEditButtonId(item.block)}
                onEdit={() =>
                  setEditing({ block: item.block, draft: item.text })
                }
                onDraftChange={(draft) =>
                  setEditing({ block: item.block, draft })
                }
                onSave={() => save(item)}
                onCancel={() => {
                  focusBlock.current = item.block
                  setEditing(undefined)
                }}
                onRestore={() =>
                  saveText(
                    item.block,
                    '',
                    `Texto original restaurado: ${getVoiceBlockLabel(item.block)}.`
                  )
                }
                onRecord={() =>
                  ask({
                    blocks: [item],
                    replaces: audio !== undefined,
                    initialChoice: getInitialChoice(audio ?? latest)
                  })
                }
              />
            )
          })}
        </ul>
        {showVoice && (
          <CommercialSection
            generation={generation}
            hasTracks={hasTracks}
            recording={progress !== undefined}
          />
        )}
        <DialogFooter className="flex-wrap">
          {!voiceSettings.hasApiKey && (
            <p className="text-sm text-muted-foreground sm:basis-full">
              Para gerar os áudios, falta a chave da ElevenLabs.{' '}
              <GuardedLink
                href={VOICE_SETTINGS_PATH}
                className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-muted-foreground"
              >
                Abrir configurações
              </GuardedLink>
            </p>
          )}
          <div className="flex flex-col gap-2 sm:mr-auto sm:flex-row">
            <a
              href={getGenerationHref(generation, 'roteiro.md')}
              download
              className={buttonVariants({ variant: 'outline' })}
            >
              <Download data-icon="inline-start" aria-hidden />
              Baixar roteiro
            </a>
            {voiceAudios.length > 0 && (
              <a
                href={getGenerationHref(generation, 'locucao.zip')}
                download
                className={buttonVariants({ variant: 'outline' })}
              >
                <Download data-icon="inline-start" aria-hidden />
                Baixar áudios
              </a>
            )}
          </div>
          <Button variant="outline" onClick={copy}>
            <Copy data-icon="inline-start" aria-hidden />
            Copiar roteiro
          </Button>
          {voiceSettings.hasApiKey && (
            <Button
              disabled={busy || missing.length === 0}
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
        {guarded.leaveDialog}
      </DialogContent>
    </Dialog>
  )
}
