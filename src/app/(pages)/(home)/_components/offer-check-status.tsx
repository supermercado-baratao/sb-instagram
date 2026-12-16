'use client'

import { cn } from 'cn'
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'

import { Button } from '@/app/components/ui/shadcn/button'
import {
  describeOfferCheckItem,
  getOfferCheckLevel,
  type OfferCheckItem,
  type OfferCheckLevel
} from '@/models/store-system/store-system'

export const offerCheckLevelStyles: Record<
  OfferCheckLevel,
  // The Alert sets its icon's color with a more specific selector, which only `!` overrides
  { icon: typeof CircleCheck; className: string; alertClassName: string }
> = {
  ok: {
    icon: CircleCheck,
    className: 'text-emerald-700 dark:text-emerald-400',
    alertClassName: 'text-emerald-700! dark:text-emerald-400!'
  },
  warning: {
    icon: TriangleAlert,
    className: 'text-amber-700 dark:text-amber-400',
    alertClassName: 'text-amber-700! dark:text-amber-400!'
  },
  error: {
    icon: CircleAlert,
    className: 'text-destructive',
    alertClassName: 'text-destructive!'
  }
}

export type CodeSwap = { from: string; to: string }

export const getSwapButtonId = (slotId: string, { from, to }: CodeSwap) =>
  `${slotId}-swap-${from}-${to}`

export const getCheckId = (slotId: string) => `${slotId}-check`

type OfferCheckStatusProps = {
  slotId: string
  check: OfferCheckItem
  onSwap: (swap: CodeSwap) => void
}

export const OfferCheckStatus = ({
  slotId,
  check,
  onSwap
}: OfferCheckStatusProps) => {
  const { icon: Icon, className } =
    offerCheckLevelStyles[getOfferCheckLevel(check.status)]
  const suggested = check.results.flatMap(({ code, suggestions }) =>
    suggestions.map((suggestion) => ({ from: code, ...suggestion }))
  )

  return (
    <div className={cn('flex flex-col gap-1 text-sm', className)}>
      <div id={getCheckId(slotId)} className="flex flex-col gap-1">
        <span className="sr-only">Conferência com o sistema da loja:</span>
        {describeOfferCheckItem(check).map((line, index) => (
          // A static list, whose lines may repeat
          <p key={index} className="flex items-start gap-1.5">
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            {line}
          </p>
        ))}
      </div>
      {suggested.length > 0 && (
        <div className="flex flex-col gap-1 pl-5.5 text-foreground">
          <p>
            {suggested.length === 1
              ? 'Código parecido no sistema:'
              : 'Códigos parecidos no sistema:'}
          </p>
          <ul className="flex flex-col gap-1">
            {suggested.map(({ from, code, description }) => (
              <li key={`${from}-${code}`} className="wrap-break-word">
                <span className="font-mono">{code}</span>, {description}.{' '}
                <Button
                  id={getSwapButtonId(slotId, { from, to: code })}
                  variant="link"
                  className="h-auto p-0 underline focus-visible:ring-muted-foreground"
                  onClick={() => onSwap({ from, to: code })}
                >
                  Trocar código
                  <span className="sr-only">
                    {' '}
                    {from} por {code}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
