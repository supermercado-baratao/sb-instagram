'use client'

import { useState } from 'react'

import { Field, FieldError, FieldLabel } from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'

type MeasureFieldProps = {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  // Columns and rows take whole numbers, measures a decimal comma
  integer?: boolean
  error?: string
}

const formatValue = (value: number) =>
  Number.isFinite(value)
    ? value.toLocaleString('pt-BR', {
        maximumFractionDigits: 1,
        useGrouping: false
      })
    : ''

const parseValue = (text: string) => {
  const normalized = text.trim().replace(',', '.')
  return normalized === '' ? NaN : Number(normalized)
}

// A typed "148," keeps its comma while the store goes on typing; the form gets the number
export const MeasureField = ({
  id,
  label,
  value,
  onChange,
  integer = false,
  error
}: MeasureFieldProps) => {
  const [draft, setDraft] = useState<string>()

  return (
    <Field className="w-28" data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        value={draft ?? formatValue(value)}
        onChange={(event) => {
          setDraft(event.target.value)
          onChange(parseValue(event.target.value))
        }}
        onBlur={() => setDraft(undefined)}
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}
