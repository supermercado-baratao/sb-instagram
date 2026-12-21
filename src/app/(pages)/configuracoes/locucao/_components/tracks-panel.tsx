'use client'

import { Trash2, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import {
  type ChangeEvent,
  type RefObject,
  useId,
  useRef,
  useState,
  useTransition
} from 'react'
import { toast } from 'sonner'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/app/components/ui/shadcn/alert-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { TRACK_UPLOAD_PATH } from '@/app/helpers/navigation'
import {
  COMMERCIAL_END_MS,
  formatAudioDuration
} from '@/models/commercial/commercial'
import {
  type BackgroundTrack,
  formatIntroSeconds,
  TRACK_ACCEPT,
  TRACK_MAX_MEGABYTES,
  type UploadTrackResponse
} from '@/models/track/track'

import { removeTrackAction } from './actions'
import { TrackDialog } from './track-dialog'

const UPLOAD_FAILURE =
  'Não foi possível enviar a trilha. Confira a conexão com o app e tente de novo.'

type TrackRowProps = {
  track: BackgroundTrack
  // The row goes away with its trigger, so the focus moves there after a delete
  focusAfterRemove: RefObject<HTMLElement | null>
}

const TrackRow = ({ track, focusAfterRemove }: TrackRowProps) => {
  const [open, setOpen] = useState(false)
  const [removing, startRemove] = useTransition()
  const removed = useRef(false)

  const remove = () =>
    startRemove(async () => {
      const result = await removeTrackAction(track.id)
      setOpen(false)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      removed.current = true
      toast.success(`Trilha ${track.name} excluída.`)
    })

  return (
    <li className="flex items-center justify-between gap-4 py-4">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium wrap-break-word">{track.name}</p>
        <p className="text-sm text-muted-foreground">
          {formatAudioDuration(track.durationMs)} · a voz entra em{' '}
          {formatIntroSeconds(track.introMs)} s
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        <TrackDialog track={track} />
        <AlertDialog
          open={open}
          // Closing mid-delete would suggest it was cancelled, while the track still goes away
          onOpenChange={(next) => !removing && setOpen(next)}
        >
          <AlertDialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Excluir a trilha ${track.name}`}
              />
            }
          >
            <Trash2 aria-hidden />
          </AlertDialogTrigger>
          <AlertDialogContent
            finalFocus={() =>
              removed.current ? focusAfterRemove.current : true
            }
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                Excluir a trilha {track.name}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Os próximos comerciais usam as outras trilhas. Os comerciais já
                montados continuam como estão.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={removing}>
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={removing}
                focusableWhenDisabled
                onClick={remove}
              >
                {removing && <Spinner data-icon="inline-start" aria-hidden />}
                {removing ? 'Excluindo…' : 'Excluir'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  )
}

type TracksPanelProps = { tracks: BackgroundTrack[] }

export const TracksPanel = ({ tracks }: TracksPanelProps) => {
  const id = useId()
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const [uploading, startUpload] = useTransition()

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Cleared at once, so choosing the same file again fires another change
    input.value = ''
    if (!file) return
    startUpload(async () => {
      let result: UploadTrackResponse
      try {
        const response = await fetch(
          `${TRACK_UPLOAD_PATH}?nome=${encodeURIComponent(file.name)}`,
          { method: 'POST', body: file }
        )
        result = (await response.json()) as UploadTrackResponse
      } catch {
        result = { status: 'error', message: UPLOAD_FAILURE }
      }
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      router.refresh()
      toast.success(
        `Trilha ${result.track.name} enviada. Confira em que segundo a voz entra.`
      )
    })
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="flex w-full max-w-2xl flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-heading`} className="text-lg font-semibold">
          Trilhas de fundo
        </h2>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          O comercial completo toca a locução sobre uma destas músicas: a voz
          entra no início de cada trilha, as artes vêm com intervalos iguais e o
          fim fica com {COMMERCIAL_END_MS / 1000} segundos só de música. Com
          mais de uma trilha, o app usa a mais curta em que a locução cabe.
          Arquivo MP3, WAV, OGG, M4A ou FLAC, de até {TRACK_MAX_MEGABYTES} MB.
          As trilhas ficam nesta instância e entram no backup.
        </p>
      </div>
      {/* The button opens it, so the input stays out of the tab order and the accessibility tree */}
      <input
        ref={fileInput}
        type="file"
        accept={TRACK_ACCEPT}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={upload}
      />
      <Button
        ref={button}
        variant="outline"
        className="self-start"
        disabled={uploading}
        focusableWhenDisabled
        aria-describedby={`${id}-hint`}
        onClick={() => fileInput.current?.click()}
      >
        {uploading ? (
          <Spinner data-icon="inline-start" aria-hidden />
        ) : (
          <Upload data-icon="inline-start" aria-hidden />
        )}
        {uploading ? 'Enviando…' : 'Enviar trilha'}
      </Button>
      {tracks.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma trilha enviada.</p>
      ) : (
        <ul className="divide-y divide-border">
          {tracks.map((track) => (
            <TrackRow key={track.id} track={track} focusAfterRemove={button} />
          ))}
        </ul>
      )}
    </section>
  )
}
