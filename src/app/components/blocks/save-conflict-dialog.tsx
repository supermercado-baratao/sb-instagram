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

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })

// Formatted in the browser, since the container's clock usually runs in UTC
const describeSavedAt = (savedAt: number) => {
  const date = new Date(savedAt)
  return `${dateFormatter.format(date)} às ${timeFormatter.format(date)}`
}

type SaveConflictDialogProps = {
  // What was saved, contracted after "salvamento": "da oferta", "do aviso"
  record: string
  open: boolean
  // Kept after closing, so the text stays while the dialog fades out
  savedAt: number | undefined
  onClose: () => void
  onReload: () => void
}

// Nothing on screen is lost until the store chooses to reload (#169), so what was typed can be noted
// first. With no login, the other save is as likely the same person in another tab, and every save
// stays refused until the reload, since there is no merge of the two versions
export const SaveConflictDialog = ({
  record,
  open,
  savedAt,
  onClose,
  onReload
}: SaveConflictDialogProps) => (
  <AlertDialog
    open={open}
    onOpenChange={(open) => {
      if (!open) onClose()
    }}
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Esta página está desatualizada</AlertDialogTitle>
        {savedAt !== undefined && (
          <AlertDialogDescription>
            Ela foi aberta antes do último salvamento {record}, em{' '}
            {describeSavedAt(savedAt)}, feito em outra aba ou computador. Por
            isso, as alterações da tela não foram salvas. Para salvar,
            recarregue a página e refaça as alterações: o que está na tela agora
            será perdido.
          </AlertDialogDescription>
        )}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Continuar editando</AlertDialogCancel>
        <AlertDialogAction variant="destructive" onClick={onReload}>
          Recarregar a página
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
