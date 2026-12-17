'use client'

import { useState } from 'react'

import { Field, FieldLabel } from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import { formatPrice, parsePrice } from '@/models/offer/offer'
import type { SignPriceSource } from '@/models/sign/sign-list'

type SignPriceFieldProps = {
  id: string
  productName: string
  priceInCents: number
  // Where a price filled after the sign went in came from, while it stands
  source: SignPriceSource | undefined
  // In a table the column header shows the label, so it is only read by screen readers
  hideLabel?: boolean
  onChange: (priceInCents: number) => void
}

const sourceNotes: Record<SignPriceSource, string> = {
  offer: 'Preço da oferta atual.',
  'store-system': 'Preço do dia no sistema da loja.'
}

// Keeps what was typed, so a half-typed price ("12,") isn't reformatted under the cursor, like the
// offer's price field
export const SignPriceField = ({
  id,
  productName,
  priceInCents,
  source,
  hideLabel = false,
  onChange
}: SignPriceFieldProps) => {
  const [text, setText] = useState(
    priceInCents > 0 ? formatPrice(priceInCents) : ''
  )
  const [shownPrice, setShownPrice] = useState(priceInCents)
  const [left, setLeft] = useState(false)
  const [selectPending, setSelectPending] = useState(false)
  const invalid = left && text !== '' && parsePrice(text) === null
  const missing = left && text === ''
  const errorId = `${id}-error`
  const sourceId = `${id}-source`
  const describedBy = [
    (invalid || missing) && errorId,
    source && sourceId
  ].filter(Boolean)

  // A price filled from the offer or the store system replaces the text, and typing replaces it
  if (priceInCents !== shownPrice) {
    setShownPrice(priceInCents)
    if ((parsePrice(text) ?? 0) !== priceInCents) {
      setText(priceInCents > 0 ? formatPrice(priceInCents) : '')
      setSelectPending(true)
    }
  }

  return (
    <Field data-invalid={invalid || missing ? true : undefined}>
      {!hideLabel && (
        <FieldLabel htmlFor={id}>
          Preço<span className="sr-only"> de {productName}</span> (R$)
        </FieldLabel>
      )}
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        // Field widens a sr-only label, which would widen a table cell
        aria-label={hideLabel ? `Preço de ${productName} (R$)` : undefined}
        value={text}
        aria-invalid={invalid || missing ? true : undefined}
        aria-describedby={
          describedBy.length > 0 ? describedBy.join(' ') : undefined
        }
        onFocus={(event) => {
          if (!selectPending) return
          setSelectPending(false)
          event.target.select()
        }}
        onChange={(event) => {
          setText(event.target.value)
          setSelectPending(false)
          onChange(parsePrice(event.target.value) ?? 0)
        }}
        onBlur={() => setLeft(true)}
        className="font-mono"
      />
      {(invalid || missing) && (
        <p id={errorId} className="text-sm text-destructive">
          {missing ? 'Digite o preço da placa.' : 'Digite o preço como 12,90.'}
        </p>
      )}
      {source && (
        <p id={sourceId} className="text-sm text-muted-foreground">
          {sourceNotes[source]}
        </p>
      )}
    </Field>
  )
}
