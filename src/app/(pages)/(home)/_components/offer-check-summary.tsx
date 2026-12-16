'use client'

import { CircleAlert, X } from 'lucide-react'

import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle
} from '@/app/components/ui/shadcn/alert'
import { Button } from '@/app/components/ui/shadcn/button'
import { STORE_SYSTEM_PATH } from '@/app/helpers/navigation'
import type { OfferPage } from '@/models/offer/offer'
import { offerCheckStatuses } from '@/models/store-system/schema'
import {
  describeOfferCheck,
  findOfferCheck,
  getCurrentOfferChecks,
  getOfferCheckLevel,
  type OfferChecks
} from '@/models/store-system/store-system'

import { offerCheckLevelStyles } from './offer-check-status'

export type OfferCheckState =
  { kind: 'checked'; checks: OfferChecks } | { kind: 'error'; message: string }

const describeChanged = (count: number) =>
  count === 1
    ? '1 produto mudou depois da conferência.'
    : `${count} produtos mudaram depois da conferência.`

const joinPages = (pages: number[]) =>
  pages.length === 1
    ? `na arte ${pages[0]}`
    : `nas artes ${pages.slice(0, -1).join(', ')} e ${pages.at(-1)}`

// The pages whose posters show a product the check found a problem in, so the store knows where to go
const findPagesWithProblems = (checks: OfferChecks, pages: OfferPage[]) =>
  pages.flatMap((page, index) =>
    page.slots.slice(0, page.layout).some((slot) => {
      const status = slot && findOfferCheck(checks, slot)?.status
      return status !== null && status !== undefined && status !== 'ok'
    })
      ? [index + 1]
      : []
  )

type OfferCheckSummaryProps = {
  state: OfferCheckState
  pages: OfferPage[]
  onClose: () => void
}

export const OfferCheckSummary = ({
  state,
  pages,
  onClose
}: OfferCheckSummaryProps) => {
  const close = (
    <AlertAction>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Fechar a conferência"
        onClick={onClose}
      >
        <X aria-hidden />
      </Button>
    </AlertAction>
  )

  // The live region next to the button announces the outcome once, not on every price typed
  if (state.kind === 'error') {
    return (
      <Alert variant="destructive" role={undefined}>
        <CircleAlert aria-hidden />
        <AlertTitle>Não foi possível conferir a oferta</AlertTitle>
        <AlertDescription>
          <p>
            {state.message} A oferta não foi alterada.{' '}
            <GuardedLink href={STORE_SYSTEM_PATH}>
              Abrir configurações do sistema da loja
            </GuardedLink>
          </p>
        </AlertDescription>
        {close}
      </Alert>
    )
  }

  const { current, changed } = getCurrentOfferChecks(state.checks, pages)
  const worst = offerCheckStatuses.find((status) =>
    current.some((check) => check.status === status)
  )
  const { icon: Icon, alertClassName } =
    offerCheckLevelStyles[worst ? getOfferCheckLevel(worst) : 'ok']
  const problemPages = findPagesWithProblems(state.checks, pages)

  return (
    <Alert role={undefined}>
      <Icon className={alertClassName} aria-hidden />
      <AlertTitle>Conferência com o sistema da loja</AlertTitle>
      <AlertDescription>
        <p>
          {current.length > 0 && `${describeOfferCheck(current)} `}
          {problemPages.length > 0 &&
            `Veja o motivo em cada produto ${joinPages(problemPages)}. `}
          {changed > 0 && `${describeChanged(changed)} Confira de novo.`}
        </p>
      </AlertDescription>
      {close}
    </Alert>
  )
}
