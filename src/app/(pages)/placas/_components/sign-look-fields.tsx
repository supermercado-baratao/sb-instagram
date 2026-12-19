'use client'

import { useId } from 'react'

import {
  ToggleGroup,
  ToggleGroupItem
} from '@/app/components/ui/shadcn/toggle-group'
import type { PosterTemplate } from '@/models/poster/poster'
import { type SignSizeId, signSizes } from '@/models/sign/sign'

import { SignSelect } from './sign-select'

type SignSizesFieldProps = {
  value: SignSizeId[]
  disabled?: boolean
  onChange: (sizes: SignSizeId[]) => void
}

// One sign per size for each product, so a store prints several kinds in one go (#180)
export const SignSizesField = ({
  value,
  disabled,
  onChange
}: SignSizesFieldProps) => {
  const id = useId()

  return (
    <div className="flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-medium">
        Tamanhos
      </span>
      <ToggleGroup
        multiple
        variant="outline"
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        value={value}
        onValueChange={(next: string[]) => {
          // In the order of the sheets, whatever the order they were picked in
          const sizes = signSizes
            .filter((size) => next.includes(size.id))
            .map((size) => size.id)
          if (sizes.length > 0) onChange(sizes)
        }}
        className="flex-wrap"
      >
        {signSizes.map((size) => (
          <ToggleGroupItem
            key={size.id}
            value={size.id}
            className="aria-pressed:border-foreground"
          >
            {size.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p id={`${id}-description`} className="text-sm text-muted-foreground">
        {value.length > 1
          ? `Cada produto ganha ${value.length} placas, uma de cada tamanho.`
          : 'Escolha mais de um para cada produto ganhar uma placa de cada tamanho.'}
      </p>
    </div>
  )
}

type SignTemplateSelectProps = {
  templates: PosterTemplate[]
  // Null when the signs it changes differ
  value: string | null
  placeholder?: string
  disabled?: boolean
  onChange: (templateId: string) => void
  className?: string
}

// Most stores have a single template, which leaves nothing to pick
export const SignTemplateSelect = ({
  templates,
  ...props
}: SignTemplateSelectProps) =>
  templates.length > 1 && (
    <SignSelect
      label="Modelo"
      options={templates.map(({ id, name }) => ({ value: id, label: name }))}
      {...props}
    />
  )
