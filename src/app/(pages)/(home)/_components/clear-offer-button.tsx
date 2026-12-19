'use client'

import type { LucideIcon } from 'lucide-react'
import { type ComponentProps, useRef, useState } from 'react'

import { Button } from '@/app/components/ui/shadcn/button'

import { ClearOfferDialog } from './clear-offer-dialog'

type ClearOfferButtonProps = {
  label: string
  size?: ComponentProps<typeof Button>['size']
  icon: LucideIcon
  title: string
  description: string
  disabled: boolean
  onConfirm: () => void
  getNextField: () => HTMLElement | null
}

export const ClearOfferButton = ({
  label,
  size,
  icon: Icon,
  disabled,
  ...dialog
}: ClearOfferButtonProps) => {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  return (
    <>
      <Button
        ref={button}
        variant="outline"
        size={size}
        disabled={disabled}
        focusableWhenDisabled
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon data-icon="inline-start" aria-hidden />
        {label}
      </Button>
      <ClearOfferDialog
        {...dialog}
        label={label}
        open={open}
        onOpenChange={setOpen}
        opener={button}
      />
    </>
  )
}
