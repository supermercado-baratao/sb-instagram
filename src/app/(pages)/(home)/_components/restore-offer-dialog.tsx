'use client'

import type { RefObject } from 'react'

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
import type { OfferBackupSummary } from '@/models/offer/offer'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const timeFormatter = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })

const describePages = (count: number) =>
  count === 1 ? '1 arte' : `${count} artes`

const describeProducts = (count: number) =>
  count === 1 ? '1 produto' : `${count} produtos`

const describeMissing = (count: number) =>
  count === 1
    ? ' 1 produto foi excluído do cadastro desde então e fica de fora.'
    : ` ${count} produtos foram excluídos do cadastro desde então e ficam de fora.`

// Only rendered while the dialog is open, so the time is written in the browser's zone
const describeBackup = (backup: OfferBackupSummary) => {
  const replacedAt = new Date(backup.replacedAt)
  return `Traz de volta a oferta como estava até ${dateFormatter.format(replacedAt)} às ${timeFormatter.format(replacedAt)}: ${describePages(backup.pageCount)} e ${describeProducts(backup.productCount)}, com os preços, a validade e os textos do destaque.${backup.missingProductCount > 0 ? describeMissing(backup.missingProductCount) : ''} A oferta atual fica guardada no lugar dela, então dá para desfazer voltando à versão anterior de novo. As ofertas geradas não mudam.`
}

type RestoreOfferDialogProps = {
  backup: OfferBackupSummary | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  opener: RefObject<HTMLElement | null>
  onConfirm: () => void
}

export const RestoreOfferDialog = ({
  backup,
  open,
  onOpenChange,
  opener,
  onConfirm
}: RestoreOfferDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent finalFocus={opener}>
      <AlertDialogHeader>
        <AlertDialogTitle>Voltar à versão anterior?</AlertDialogTitle>
        {backup && (
          <AlertDialogDescription>
            {describeBackup(backup)}
          </AlertDialogDescription>
        )}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction
          onClick={() => {
            onOpenChange(false)
            onConfirm()
          }}
        >
          Voltar à versão anterior
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
