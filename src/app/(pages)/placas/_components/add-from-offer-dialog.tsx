'use client'

import { TicketPercent } from 'lucide-react'
import { useState, useTransition } from 'react'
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
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import type { OfferItem } from '@/models/offer/offer'
import type { OfferSignLook } from '@/models/sign/sign-list'

import { listOfferSignItemsAction } from './actions'
import { bannerOptions, SignSelect, sizeOptions } from './sign-select'

type AddFromOfferDialogProps = {
  initialLook: OfferSignLook
  disabled: boolean
  onAdd: (items: OfferItem[], look: OfferSignLook) => void
}

export const AddFromOfferDialog = ({
  initialLook,
  disabled,
  onAdd
}: AddFromOfferDialogProps) => {
  const [open, setOpen] = useState(false)
  const [look, setLook] = useState(initialLook)
  const [adding, startAdd] = useTransition()

  const changeOpen = (next: boolean) => {
    if (adding) return
    // Each opening starts from the list's last sign, like a scan
    if (next) setLook(initialLook)
    setOpen(next)
  }

  const add = () =>
    startAdd(async () => {
      const result = await listOfferSignItemsAction()
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setOpen(false)
      onAdd(result.items, look)
    })

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button variant="outline" />} disabled={disabled}>
        <TicketPercent data-icon="inline-start" aria-hidden />
        Adicionar da oferta
      </DialogTrigger>
      <DialogContent showCloseButton={!adding}>
        <DialogHeader>
          <DialogTitle>Adicionar da oferta</DialogTitle>
          <DialogDescription>
            Cada produto das artes da oferta salva ganha uma placa de promoção,
            com o preço da oferta. Os produtos que já estão na lista e os que
            ficam fora da arte não entram.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <SignSelect
            label="Tamanho"
            value={look.size}
            options={sizeOptions}
            onChange={(size) => setLook((current) => ({ ...current, size }))}
          />
          <SignSelect
            label="Faixa"
            value={look.banner}
            options={bannerOptions}
            onChange={(banner) =>
              setLook((current) => ({ ...current, banner }))
            }
          />
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} disabled={adding}>
            Cancelar
          </DialogClose>
          <Button onClick={add} disabled={adding}>
            {adding && <Spinner data-icon="inline-start" />}
            {adding ? 'Adicionando…' : 'Adicionar placas'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
