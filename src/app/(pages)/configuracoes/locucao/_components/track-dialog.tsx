'use client'

import { Pencil, Save, Timer } from 'lucide-react'
import { type FormEvent, useId, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/app/components/ui/shadcn/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { getTrackHref } from '@/app/helpers/navigation'
import { useGuardedDialog } from '@/app/hooks/use-guarded-dialog'
import { formatAudioDuration } from '@/models/commercial/commercial'
import {
  type BackgroundTrack,
  formatIntroSeconds,
  getMaxIntroMs,
  parseIntroSeconds
} from '@/models/track/track'

import { updateTrackAction } from './actions'

const getIntroError = (introMs: number | undefined, maxIntroMs: number) => {
  if (introMs === undefined) return 'Digite os segundos, por exemplo 9 ou 8,5.'
  if (introMs > maxIntroMs) {
    return `Use até ${formatIntroSeconds(maxIntroMs)} segundos, para sobrar trilha para a locução.`
  }
}

type TrackDialogProps = { track: BackgroundTrack }

export const TrackDialog = ({ track }: TrackDialogProps) => {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(track.name)
  const [intro, setIntro] = useState(formatIntroSeconds(track.introMs))
  const [nameError, setNameError] = useState<string>()
  const [introError, setIntroError] = useState<string>()
  const [saving, startSave] = useTransition()
  const nameInput = useRef<HTMLInputElement>(null)
  const introInput = useRef<HTMLInputElement>(null)
  const player = useRef<HTMLAudioElement>(null)
  const maxIntroMs = getMaxIntroMs(track.durationMs)
  const guard = useGuardedDialog({
    open,
    dirty: name !== track.name || intro !== formatIntroSeconds(track.introMs),
    onOpenChange: (isOpen) => {
      if (isOpen) {
        setName(track.name)
        setIntro(formatIntroSeconds(track.introMs))
        setNameError(undefined)
        setIntroError(undefined)
      }
      setOpen(isOpen)
    }
  })

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const introMs = parseIntroSeconds(intro)
    const nextNameError =
      name.trim() === '' ? 'Dê um nome à trilha.' : undefined
    const nextIntroError = getIntroError(introMs, maxIntroMs)
    setNameError(nextNameError)
    setIntroError(nextIntroError)
    if (nextNameError) {
      nameInput.current?.focus()
      return
    }
    if (nextIntroError || introMs === undefined) {
      introInput.current?.focus()
      return
    }
    startSave(async () => {
      const result = await updateTrackAction({
        id: track.id,
        name: name.trim(),
        introMs
      })
      toast.dismiss()
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setOpen(false)
      toast.success(`Trilha ${result.track.name} salva.`)
    })
  }

  const takePlayerTime = () => {
    const time = player.current?.currentTime ?? 0
    setIntro(formatIntroSeconds(Math.round(time * 10) * 100))
    setIntroError(undefined)
  }

  return (
    <Dialog open={open} onOpenChange={guard.onOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Editar a trilha ${track.name}`}
          />
        }
      >
        <Pencil aria-hidden />
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form noValidate onSubmit={save} className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>Editar a trilha {track.name}</DialogTitle>
            <DialogDescription>
              A trilha tem {formatAudioDuration(track.durationMs)}. O comercial
              toca a trilha inteira, com a locução a partir do início da voz.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field data-invalid={nameError !== undefined}>
              <FieldLabel htmlFor={`${id}-name`}>Nome</FieldLabel>
              <Input
                ref={nameInput}
                id={`${id}-name`}
                value={name}
                maxLength={100}
                aria-invalid={nameError !== undefined}
                aria-describedby={nameError ? `${id}-name-error` : undefined}
                onChange={(event) => setName(event.target.value)}
              />
              {nameError && (
                <FieldError id={`${id}-name-error`}>{nameError}</FieldError>
              )}
            </Field>
            <Field data-invalid={introError !== undefined}>
              <FieldLabel htmlFor={`${id}-intro`}>
                Início da voz, em segundos
              </FieldLabel>
              <Input
                ref={introInput}
                id={`${id}-intro`}
                inputMode="decimal"
                autoComplete="off"
                className="max-w-32"
                value={intro}
                aria-invalid={introError !== undefined}
                aria-describedby={`${id}-intro-description${introError ? ` ${id}-intro-error` : ''}`}
                onChange={(event) => setIntro(event.target.value)}
              />
              <FieldDescription id={`${id}-intro-description`}>
                Quanto tempo a música toca sozinha antes da locução. Ouça a
                trilha abaixo, pause onde a voz deve entrar e use o ponto do
                player.
              </FieldDescription>
              {introError && (
                <FieldError id={`${id}-intro-error`}>{introError}</FieldError>
              )}
            </Field>
            <div className="flex flex-col gap-2">
              <audio
                ref={player}
                controls
                preload="none"
                src={getTrackHref(track.id)}
                aria-label={`Trilha ${track.name}`}
                className="h-10 w-full"
              />
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={takePlayerTime}
              >
                <Timer data-icon="inline-start" aria-hidden />
                Usar o ponto do player
              </Button>
            </div>
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={saving} focusableWhenDisabled>
              {saving ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Save data-icon="inline-start" aria-hidden />
              )}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </form>
        {guard.leaveDialog}
      </DialogContent>
    </Dialog>
  )
}
