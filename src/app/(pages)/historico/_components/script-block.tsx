'use client'

import {
  AudioLines,
  CircleAlert,
  Pencil,
  RefreshCw,
  RotateCcw
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { Badge } from '@/app/components/ui/shadcn/badge'
import { Button } from '@/app/components/ui/shadcn/button'
import { Field, FieldError, FieldLabel } from '@/app/components/ui/shadcn/field'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { Textarea } from '@/app/components/ui/shadcn/textarea'
import { getVoiceAudioHref } from '@/app/helpers/generation'
import type { Generation } from '@/models/generation/generation'
import { SCRIPT_EDIT_MAX_LENGTH } from '@/models/generation/script-edits'
import {
  getVoiceBlockLabel,
  type VoiceAudio,
  type VoiceBlock
} from '@/models/generation/voice-audio'
import { countCharacters } from '@/models/voice/voice'

import { RestoreScriptDialog } from './restore-script-dialog'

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

type ScriptBlockProps = {
  generation: Generation
  item: VoiceBlock
  audio: VoiceAudio | undefined
  edited: boolean
  // The audio speaks a text the store edited afterwards
  stale: boolean
  modelName: string | undefined
  // Undefined while another block is edited
  draft: string | undefined
  // A blank text is refused next to the field, since restoring is confirmed apart
  draftError: string | undefined
  saving: boolean
  // Without the ElevenLabs key the text can still be edited and copied
  canRecord: boolean
  recording: boolean
  busy: boolean
  editButtonId: string
  onEdit: () => void
  onDraftChange: (text: string) => void
  onSave: () => void
  onCancel: () => void
  onRestore: () => void
  onRecord: () => void
}

export const ScriptBlock = ({
  generation,
  item: { block, text },
  audio,
  edited,
  stale,
  modelName,
  draft,
  draftError,
  saving,
  canRecord,
  recording,
  busy,
  editButtonId,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
  onRestore,
  onRecord
}: ScriptBlockProps) => {
  const id = useId()
  const [restoring, setRestoring] = useState(false)
  const label = getVoiceBlockLabel(block)
  const action = audio ? 'Gerar de novo' : 'Gerar'
  const editing = draft !== undefined
  const textarea = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (draftError) textarea.current?.focus()
  }, [draftError])

  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          {/* Inside the heading, so browsing by headings tells an edited block apart */}
          <h3
            id={`${id}-heading`}
            className="flex flex-wrap items-center gap-2 font-medium"
          >
            {label}
            {edited && <Badge variant="secondary">Texto editado</Badge>}
          </h3>
          <p className="text-sm text-muted-foreground">
            {audio
              ? `${audio.voiceName} · ${modelName ?? audio.modelId}`
              : 'Sem áudio'}
            {` · ${countCharacters(editing ? draft : text).toLocaleString('pt-BR')} caracteres`}
          </p>
        </div>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <Button
              id={editButtonId}
              variant="outline"
              size="sm"
              disabled={busy}
              focusableWhenDisabled
              aria-label={`Editar texto: ${label}`}
              onClick={onEdit}
            >
              <Pencil data-icon="inline-start" aria-hidden />
              Editar
            </Button>
            {edited && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                focusableWhenDisabled
                aria-label={`Restaurar original: ${label}`}
                onClick={() => setRestoring(true)}
              >
                <RotateCcw data-icon="inline-start" aria-hidden />
                Restaurar original
              </Button>
            )}
            {canRecord && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                focusableWhenDisabled
                aria-label={`${recording ? 'Gerando' : action}: ${label}`}
                onClick={onRecord}
              >
                <RecordIcon recording={recording} again={audio !== undefined} />
                {recording ? 'Gerando…' : action}
              </Button>
            )}
          </div>
        )}
      </div>
      {editing ? (
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            onSave()
          }}
        >
          <Field data-invalid={draftError !== undefined}>
            <FieldLabel htmlFor={`${id}-text`}>Texto: {label}</FieldLabel>
            {/* Read-only rather than disabled while saving, so it keeps the focus if the save fails */}
            <Textarea
              ref={textarea}
              id={`${id}-text`}
              value={draft}
              maxLength={SCRIPT_EDIT_MAX_LENGTH}
              autoFocus
              readOnly={saving}
              aria-invalid={draftError !== undefined}
              aria-describedby={draftError ? `${id}-error` : undefined}
              className="max-h-80"
              onChange={(event) => onDraftChange(event.target.value)}
            />
            {draftError && (
              <FieldError id={`${id}-error`}>{draftError}</FieldError>
            )}
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={onCancel}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              focusableWhenDisabled
            >
              {saving && <Spinner data-icon="inline-start" aria-hidden />}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-sm whitespace-pre-wrap">{text}</p>
      )}
      {audio && (
        <div className="flex flex-col gap-1">
          {/* The text it speaks is right above */}
          <audio
            key={audio.createdAt}
            controls
            preload="none"
            src={getVoiceAudioHref(generation, audio)}
            aria-label={`Áudio: ${label}`}
            aria-describedby={stale ? `${id}-stale` : undefined}
            className="h-10 w-full"
          />
          {stale && (
            <p
              id={`${id}-stale`}
              className="flex items-center gap-1.5 text-sm text-muted-foreground"
            >
              <CircleAlert className="size-4 shrink-0" aria-hidden />O texto
              mudou depois deste áudio. Gere de novo para ele falar o texto
              atual.
            </p>
          )}
        </div>
      )}
      <RestoreScriptDialog
        label={label}
        open={restoring}
        onOpenChange={setRestoring}
        finalFocus={() =>
          document.querySelector<HTMLElement>(`#${CSS.escape(editButtonId)}`)
        }
        onRestore={() => {
          setRestoring(false)
          onRestore()
        }}
      />
    </li>
  )
}
