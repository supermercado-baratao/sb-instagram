'use client'

import { type ReactNode, useState } from 'react'

import {
  Field,
  FieldDescription,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import { normalizeHexColor } from '@/models/brand/brand'

type ColorFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  // Shown under the field and read with it
  description?: ReactNode
  // Beside the code, such as a button that brings the default back
  action?: ReactNode
}

// The native picker makes an exact brand color hard to hit, so the code can be typed or
// pasted next to it (#102). Only a complete code reaches the template, and leaving the
// field drops an incomplete one.
export const ColorField = ({
  id,
  label,
  value,
  onChange,
  description,
  action
}: ColorFieldProps) => {
  const [draft, setDraft] = useState<string>()
  const descriptionId = description ? `${id}-description` : undefined

  return (
    <Field className="w-auto">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Input
          id={id}
          type="color"
          className="h-8 w-16 cursor-pointer p-1"
          aria-describedby={descriptionId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <Input
          aria-label={`${label} (código)`}
          aria-describedby={descriptionId}
          autoComplete="off"
          spellCheck={false}
          maxLength={9}
          className="w-24 font-mono"
          value={draft ?? value}
          onChange={(event) => {
            setDraft(event.target.value)
            const color = normalizeHexColor(event.target.value)
            if (color) onChange(color)
          }}
          onBlur={() => setDraft(undefined)}
        />
        {action}
      </div>
      {description && (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      )}
    </Field>
  )
}
