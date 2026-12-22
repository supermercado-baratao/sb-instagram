'use client'

import { useId } from 'react'

import {
  ToggleGroup,
  ToggleGroupItem
} from '@/app/components/ui/shadcn/toggle-group'

type ChoiceToggleProps<T extends string> = {
  label: string
  value: T
  options: readonly { id: T; name: string }[]
  onChange: (value: T) => void
  description?: string
}

export const ChoiceToggle = <T extends string>({
  label,
  value,
  options,
  onChange,
  description
}: ChoiceToggleProps<T>) => {
  const id = useId()

  return (
    <div className="flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-medium">
        {label}
      </span>
      <ToggleGroup
        variant="outline"
        spacing={0}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-description` : undefined}
        value={[value]}
        onValueChange={([next]) => {
          const option = options.find((candidate) => candidate.id === next)
          if (option) onChange(option.id)
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.id}
            value={option.id}
            className="aria-pressed:border-foreground"
          >
            {option.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {description && (
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  )
}
