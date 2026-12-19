'use client'

import { AudioLines } from 'lucide-react'
import { type FormEvent, useId, useRef, useState } from 'react'

import { VoiceFields } from '@/app/components/blocks/voice/voice-fields'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/app/components/ui/shadcn/dialog'
import type { useVoiceOptions } from '@/app/hooks/use-voice-options'
import {
  getVoiceBlockLabel,
  type VoiceBlock
} from '@/models/generation/voice-audio'
import {
  countCharacters,
  exceedsModelLimit,
  type Voice,
  type VoicePreference
} from '@/models/voice/voice'

export type VoiceChoice = { voice: Voice; modelId: string }

type RecordVoiceDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blocks: VoiceBlock[]
  // Recording a block again takes the place of the audio it has
  replaces: boolean
  initialChoice: VoicePreference
  options: ReturnType<typeof useVoiceOptions>
  onRecord: (choice: VoiceChoice) => void
}

// Every recording is charged by character, so it is always confirmed with what it sends
export const RecordVoiceDialog = ({
  open,
  onOpenChange,
  blocks,
  replaces,
  initialChoice,
  options,
  onRecord
}: RecordVoiceDialogProps) => {
  const limitId = useId()
  const [choice, setChoice] = useState(initialChoice)
  const [voiceError, setVoiceError] = useState<string>()
  const voiceSelect = useRef<HTMLButtonElement>(null)
  const characters = blocks.reduce(
    (total, { text }) => total + countCharacters(text),
    0
  )
  const model =
    options.state.status === 'ready'
      ? options.state.options.models.find(({ id }) => id === choice.modelId)
      : undefined
  const tooLong = blocks.filter(({ text }) => exceedsModelLimit(text, model))

  const record = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The form sits inside another dialog's React tree, where its submit would bubble
    event.stopPropagation()
    if (!choice.voice) {
      setVoiceError('Escolha uma voz.')
      voiceSelect.current?.focus()
      return
    }
    if (!choice.modelId || tooLong.length > 0) return
    onRecord({ voice: choice.voice, modelId: choice.modelId })
  }

  const target =
    blocks.length === 1
      ? getVoiceBlockLabel(blocks[0].block)
      : `${blocks.length} áudios`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <form noValidate onSubmit={record} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>
              {replaces ? 'Gerar de novo' : 'Gerar'}: {target}
            </DialogTitle>
            <DialogDescription>
              O texto, com {characters.toLocaleString('pt-BR')} caracteres, é
              enviado à ElevenLabs e gasta créditos da conta da loja.
              {replaces && ' O áudio atual é substituído.'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <VoiceFields
              value={choice}
              state={options.state}
              voiceRef={voiceSelect}
              voiceError={voiceError}
              onChange={(next) => {
                setChoice(next)
                setVoiceError(undefined)
              }}
              onRetry={() => void options.load()}
            />
          </div>
          <p
            id={limitId}
            role="status"
            className={
              tooLong.length > 0 ? 'text-sm text-destructive' : 'sr-only'
            }
          >
            {tooLong.length > 0 &&
              `Passa do limite do modelo: ${tooLong
                .map(
                  ({ block, text }) =>
                    `${getVoiceBlockLabel(block)} (${countCharacters(text).toLocaleString('pt-BR')} caracteres)`
                )
                .join(', ')}. Escolha outro modelo.`}
          </p>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              type="submit"
              disabled={tooLong.length > 0}
              aria-describedby={tooLong.length > 0 ? limitId : undefined}
              focusableWhenDisabled
            >
              <AudioLines data-icon="inline-start" aria-hidden />
              {replaces ? 'Gerar de novo' : 'Gerar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
