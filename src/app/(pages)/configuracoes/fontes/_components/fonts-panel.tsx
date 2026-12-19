'use client'

import { Trash2, Upload } from 'lucide-react'
import {
  type ChangeEvent,
  type RefObject,
  useId,
  useRef,
  useState,
  useTransition
} from 'react'
import { toast } from 'sonner'

import { SignFontFaces } from '@/app/components/blocks/sign/font-faces'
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
import {
  FONT_ACCEPT,
  FONT_MAX_MEGABYTES,
  getFontFamily,
  type StoreFont
} from '@/models/font/font'

import { removeFontAction, uploadFontAction } from './actions'

const SAMPLE = 'AÇÚCAR REFINADO R$ 12,99'

type FontRowProps = {
  font: StoreFont
  // The row goes away with its trigger, so the focus moves there after a delete
  focusAfterRemove: RefObject<HTMLElement | null>
}

const FontRow = ({ font, focusAfterRemove }: FontRowProps) => {
  const [open, setOpen] = useState(false)
  const [removing, startRemove] = useTransition()
  const removed = useRef(false)

  const remove = () =>
    startRemove(async () => {
      const result = await removeFontAction(font.id)
      setOpen(false)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      removed.current = true
      toast.success(`Fonte ${font.name} excluída.`)
    })

  return (
    <li className="flex items-center justify-between gap-4 py-4">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">{font.name}</p>
        <p
          aria-hidden
          className="truncate text-2xl"
          style={{ fontFamily: `"${getFontFamily(font.id)}"` }}
        >
          {SAMPLE}
        </p>
      </div>
      <AlertDialog
        open={open}
        // Closing mid-delete would suggest it was cancelled, while the font still goes away
        onOpenChange={(next) => !removing && setOpen(next)}
      >
        <AlertDialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Excluir a fonte ${font.name}`}
            />
          }
        >
          <Trash2 aria-hidden />
        </AlertDialogTrigger>
        <AlertDialogContent
          finalFocus={() => (removed.current ? focusAfterRemove.current : true)}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir a fonte {font.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              As placas e os perfis que usam esta fonte passam a sair com a
              fonte padrão.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancelar</AlertDialogCancel>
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
    </li>
  )
}

type FontsPanelProps = {
  fonts: StoreFont[]
}

export const FontsPanel = ({ fonts }: FontsPanelProps) => {
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const [uploading, startUpload] = useTransition()

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Cleared at once, so choosing the same file again fires another change
    input.value = ''
    if (!file) return
    const formData = new FormData()
    formData.set('font', file)
    startUpload(async () => {
      const result = await uploadFontAction(formData)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      toast.success(`Fonte ${result.font.name} enviada.`)
    })
  }

  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <SignFontFaces fonts={fonts} />
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Fontes</h1>
        <p className="text-muted-foreground">
          Fontes da loja para as placas de preço. Cada pessoa escolhe as suas em
          Configurações → Perfil.
        </p>
      </header>

      <section aria-labelledby={`${id}-upload`} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-upload`} className="text-lg font-semibold">
            Enviar fonte
          </h2>
          <p id={`${id}-upload-hint`} className="text-sm text-muted-foreground">
            Arquivo TTF, OTF, WOFF ou WOFF2, de até {FONT_MAX_MEGABYTES} MB. Use
            só fontes que a loja tem licença para usar. Elas ficam nesta
            instância e entram no backup.
          </p>
        </div>
        {/* The button opens it, so the input stays out of the tab order and the accessibility tree */}
        <input
          ref={fileInput}
          type="file"
          accept={FONT_ACCEPT}
          tabIndex={-1}
          aria-hidden
          className="sr-only"
          onChange={upload}
        />
        <Button
          ref={button}
          className="self-start"
          disabled={uploading}
          focusableWhenDisabled
          aria-describedby={`${id}-upload-hint`}
          onClick={() => fileInput.current?.click()}
        >
          {uploading ? (
            <Spinner data-icon="inline-start" aria-hidden />
          ) : (
            <Upload data-icon="inline-start" aria-hidden />
          )}
          {uploading ? 'Enviando…' : 'Escolher arquivo de fonte'}
        </Button>
      </section>

      <section aria-labelledby={`${id}-list`} className="flex flex-col gap-2">
        <h2 id={`${id}-list`} className="text-lg font-semibold">
          Fontes enviadas
        </h2>
        {fonts.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhuma fonte enviada. As placas usam as fontes padrão, Archivo
            Black e Arimo.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {fonts.map((font) => (
              <FontRow key={font.id} font={font} focusAfterRemove={button} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
