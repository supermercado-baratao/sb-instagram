'use client'

import { type RefObject, useRef, useTransition } from 'react'
import { toast } from 'sonner'

import { deleteGenerationAction } from '@/app/(pages)/historico/actions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/app/components/ui/shadcn/alert-dialog'
import { GENERATIONS_HEADING_ID } from '@/app/helpers/generation'
import type { Generation } from '@/models/generation/generation'

// The deleted card takes the trigger with it, so focus would fall back to <body>
const getFinalFocus = () =>
  document.querySelector<HTMLElement>(`#${GENERATIONS_HEADING_ID}`)

type DeleteGenerationDialogProps = {
  generation: Generation
  open: boolean
  onOpenChange: (open: boolean) => void
  finalFocus: RefObject<HTMLElement | null>
}

export const DeleteGenerationDialog = ({
  generation,
  open,
  onOpenChange,
  finalFocus
}: DeleteGenerationDialogProps) => {
  const [deleting, startDelete] = useTransition()
  const deleted = useRef(false)

  const confirm = () =>
    startDelete(async () => {
      const result = await deleteGenerationAction(generation.id)
      onOpenChange(false)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      deleted.current = true
      getFinalFocus()?.focus()
      toast.success(`Oferta ${generation.number} excluída do histórico.`)
    })

  return (
    <AlertDialog
      open={open}
      // Closing mid-delete would suggest it was cancelled, while the card still disappears
      onOpenChange={(next) => !deleting && onOpenChange(next)}
    >
      <AlertDialogContent
        finalFocus={() =>
          deleted.current ? getFinalFocus() : finalFocus.current
        }
      >
        <AlertDialogHeader>
          <AlertDialogTitle>
            Excluir a oferta {generation.number}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            As artes, o PDF e os textos desta oferta serão apagados. A oferta
            atual e o resto do histórico continuam como estão.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            focusableWhenDisabled
            onClick={confirm}
          >
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
