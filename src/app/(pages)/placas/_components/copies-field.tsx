'use client'

import { useState } from 'react'

import { Input } from '@/app/components/ui/shadcn/input'
import { SIGN_MAX_COPIES } from '@/models/sign/sign-list'

export const parseCopies = (text: string) => {
  const copies = Number(text)
  return Number.isSafeInteger(copies) &&
    copies >= 1 &&
    copies <= SIGN_MAX_COPIES
    ? copies
    : undefined
}

type CopiesFieldProps = {
  id: string
  label: string
  copies: number
  onChange: (copies: number) => void
}

// Keeps what is typed, so the field can be cleared before typing another number
export const CopiesField = ({
  id,
  label,
  copies,
  onChange
}: CopiesFieldProps) => {
  const [text, setText] = useState(String(copies))
  const [shownCopies, setShownCopies] = useState(copies)

  // A batch change replaces what the field shows
  if (copies !== shownCopies) {
    setShownCopies(copies)
    setText(String(copies))
  }

  return (
    <Input
      id={id}
      type="number"
      min={1}
      max={SIGN_MAX_COPIES}
      // Field widens a sr-only label, which would widen a table cell, so it goes without one
      aria-label={label}
      value={text}
      onChange={(event) => {
        setText(event.target.value)
        const next = parseCopies(event.target.value)
        if (next !== undefined) onChange(next)
      }}
      onBlur={() => setText(String(copies))}
    />
  )
}
