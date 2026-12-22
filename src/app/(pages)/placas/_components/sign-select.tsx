'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { cn } from 'cn'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { signBanners, signKinds } from '@/models/sign/sign'
import type { SignSize } from '@/models/sign/size'

export const kindOptions = signKinds.map(({ id, name }) => ({
  value: id,
  label: name
}))

export const bannerOptions = signBanners.map((banner) => ({
  value: banner,
  label: banner
}))

export const getSizeOptions = (sizes: SignSize[]) =>
  sizes.map(({ id, name }) => ({ value: id, label: name }))

type SignSelectProps<T extends string> = {
  label: string
  // In a table the column header shows the label, so it is only read by screen readers
  hideLabel?: boolean
  // null when the signs it changes differ, shown as the placeholder
  value: T | null
  placeholder?: string
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  disabled?: boolean
  className?: string
}

export const SignSelect = <T extends string>({
  label,
  hideLabel = false,
  value,
  placeholder,
  options,
  onChange,
  disabled,
  className
}: SignSelectProps<T>) => (
  <Select
    items={options}
    value={value}
    disabled={disabled}
    onValueChange={(next) => {
      const option = options.find((candidate) => candidate.value === next)
      if (option) onChange(option.value)
    }}
  >
    <div className={cn('flex flex-col gap-2', className)}>
      <SelectPrimitive.Label
        className={hideLabel ? 'sr-only' : 'w-fit text-sm font-medium'}
      >
        {label}
      </SelectPrimitive.Label>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </div>
  </Select>
)
