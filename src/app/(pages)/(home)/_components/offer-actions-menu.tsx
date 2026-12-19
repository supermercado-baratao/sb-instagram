'use client'

import { ChevronDown, Eraser, History } from 'lucide-react'
import { useRef, useState } from 'react'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import {
  countProducts,
  type OfferBackupSummary,
  type OfferPage
} from '@/models/offer/offer'

import { CLEAR_NOTE, ClearOfferDialog } from './clear-offer-dialog'
import { PRICE_MISSING_ATTRIBUTE } from './price-field'
import { RestoreOfferDialog } from './restore-offer-dialog'

type OfferDialog = 'restore' | 'prices' | 'products'

const describeKept = (count: number) =>
  count === 1 ? 'O produto continua' : `Os ${count} produtos continuam`

const describeRemoved = (count: number) =>
  count === 1 ? 'O produto sai' : `Os ${count} produtos saem`

const describeScope = (count: number) =>
  count === 1
    ? 'Vale para a única arte da oferta.'
    : `Vale para todas as ${count} artes da oferta.`

type OfferActionsMenuProps = {
  pages: OfferPage[]
  selectedIndex: number
  backup: OfferBackupSummary | undefined
  dirty: boolean
  busy: boolean
  restoring: boolean
  onRestore: () => void
  onClearPrices: () => void
  onClearProducts: () => void
}

// What is rarely needed and reaches the whole offer, apart from the week's buttons (#184)
export const OfferActionsMenu = ({
  pages,
  selectedIndex,
  backup,
  dirty,
  busy,
  restoring,
  onRestore,
  onClearPrices,
  onClearProducts
}: OfferActionsMenuProps) => {
  const [dialog, setDialog] = useState<OfferDialog>()
  const trigger = useRef<HTMLButtonElement>(null)
  const productCount = countProducts(pages)
  const filledPageCount = pages.filter(
    (page) => countProducts([page]) > 0
  ).length

  let restoreHint: string | undefined
  if (!backup) restoreHint = 'Fica disponível depois de salvar uma alteração.'
  // Saving would replace the stored version, which is what the store wants back
  else if (dirty) {
    restoreHint = 'Antes, recarregue a página para descartar o que mudou.'
  }

  const changeDialog = (name: OfferDialog) => (open: boolean) =>
    setDialog(open ? name : undefined)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          disabled={busy}
          render={<Button variant="outline" focusableWhenDisabled />}
        >
          {restoring && <Spinner data-icon="inline-start" aria-hidden />}
          {restoring ? 'Voltando…' : 'Mais ações'}
          {!restoring && <ChevronDown data-icon="inline-end" aria-hidden />}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-auto max-w-80"
          // Unmounting after its exit animation, the menu would take the focus from the open dialog
          finalFocus={() => !dialog}
        >
          <DropdownMenuItem
            disabled={restoreHint !== undefined}
            onClick={() => setDialog('restore')}
          >
            <History aria-hidden />
            <span className="flex flex-col">
              Voltar à versão anterior…
              {restoreHint && <span className="text-xs">{restoreHint}</span>}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={productCount === 0}
            onClick={() => setDialog('prices')}
          >
            <Eraser aria-hidden />
            Limpar preços de todas as artes…
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={productCount === 0}
            onClick={() => setDialog('products')}
          >
            <Eraser aria-hidden />
            Limpar produtos de todas as artes…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RestoreOfferDialog
        backup={backup}
        open={dialog === 'restore'}
        onOpenChange={changeDialog('restore')}
        opener={trigger}
        onConfirm={onRestore}
      />
      <ClearOfferDialog
        label="Limpar preços de todas as artes"
        title="Limpar os preços de todas as artes?"
        description={`${describeScope(pages.length)} ${describeKept(productCount)} ${filledPageCount === 1 ? 'na arte' : 'nas artes'}, sem preço, e a validade da oferta é apagada. Será preciso digitar os preços de novo para salvar. ${CLEAR_NOTE}`}
        open={dialog === 'prices'}
        onOpenChange={changeDialog('prices')}
        opener={trigger}
        getNextField={() =>
          document.querySelector<HTMLElement>(
            `[${CSS.escape(PRICE_MISSING_ATTRIBUTE)}]`
          )
        }
        onConfirm={onClearPrices}
      />
      <ClearOfferDialog
        label="Limpar produtos de todas as artes"
        title="Limpar os produtos de todas as artes?"
        description={`${describeScope(pages.length)} ${describeRemoved(productCount)} ${filledPageCount === 1 ? 'da arte' : 'das artes'}, com os preços, e a validade da oferta é apagada. As artes, os modelos e os textos do destaque continuam. ${CLEAR_NOTE}`}
        open={dialog === 'products'}
        onOpenChange={changeDialog('products')}
        opener={trigger}
        getNextField={() =>
          document.querySelector<HTMLElement>(
            `#page-${selectedIndex}-slot-0-code`
          )
        }
        onConfirm={onClearProducts}
      />
    </>
  )
}
