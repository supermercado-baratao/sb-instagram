'use client'

import { useRef } from 'react'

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

type ExpiredOfferDialogProps = {
  validUntil: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  getValidityField: () => HTMLElement | null
  onConfirm: () => void
}

export const ExpiredOfferDialog = ({
  validUntil,
  open,
  onOpenChange,
  getValidityField,
  onConfirm
}: ExpiredOfferDialogProps) => {
  const confirmed = useRef(false)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        finalFocus={() => {
          const next = confirmed.current ? true : getValidityField()
          confirmed.current = false
          return next
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>A validade já passou</AlertDialogTitle>
          <AlertDialogDescription>
            A oferta está válida até {validUntil}, e as artes saem com essa
            data.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Corrigir a validade</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              confirmed.current = true
              onOpenChange(false)
              onConfirm()
            }}
          >
            Gerar mesmo assim
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
