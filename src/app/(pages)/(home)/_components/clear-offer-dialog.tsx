'use client'

import { type RefObject, useRef } from 'react'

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

export const CLEAR_NOTE =
  'A limpeza só vale depois de salvar a oferta, e as ofertas geradas não mudam.'

type ClearOfferDialogProps = {
  label: string
  title: string
  description: string
  open: boolean
  onOpenChange: (open: boolean) => void
  opener: RefObject<HTMLElement | null>
  onConfirm: () => void
  getNextField: () => HTMLElement | null
}

export const ClearOfferDialog = ({
  label,
  title,
  description,
  open,
  onOpenChange,
  opener,
  onConfirm,
  getNextField
}: ClearOfferDialogProps) => {
  const confirmed = useRef(false)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        // A scanner types right after clearing
        finalFocus={() => {
          const next = confirmed.current ? getNextField() : opener.current
          confirmed.current = false
          return next
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              confirmed.current = true
              onOpenChange(false)
              onConfirm()
            }}
          >
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
