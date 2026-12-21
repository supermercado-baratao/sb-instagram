'use client'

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

type RestoreScriptDialogProps = {
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onRestore: () => void
  // The restore button leaves with the edit, so the focus goes to the block's edit button
  finalFocus: () => HTMLElement | null
}

// The edited text isn't kept anywhere else, so restoring is confirmed
export const RestoreScriptDialog = ({
  label,
  open,
  onOpenChange,
  onRestore,
  finalFocus
}: RestoreScriptDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent finalFocus={finalFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>Restaurar o texto original?</AlertDialogTitle>
        <AlertDialogDescription>
          {label}: o texto editado é descartado e volta o texto gerado com a
          oferta.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction onClick={onRestore}>
          Restaurar original
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
