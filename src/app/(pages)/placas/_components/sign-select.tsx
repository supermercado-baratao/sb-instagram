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
import { signBanners, signSizes, signStyles } from '@/models/sign/sign'

export const styleOptions = signStyles.map(({ id, name }) => ({
  value: id,
  label: name
}))

export const bannerOptions = signBanners.map((banner) => ({
  value: banner,
  label: banner
}))

export const sizeOptions = signSizes.map(({ id, name }) => ({
  value: id,
  label: name
}))

type SignSelectProps<T extends string> = {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

export const SignSelect = <T extends string>({
  label,
  value,
  options,
  onChange,
  className
}: SignSelectProps<T>) => (
  <Select
    items={options}
    value={value}
    onValueChange={(next) => {
      const option = options.find((candidate) => candidate.value === next)
      if (option) onChange(option.value)
    }}
  >
    <div className={cn('flex flex-col gap-2', className)}>
      <SelectPrimitive.Label className="w-fit text-sm font-medium">
        {label}
      </SelectPrimitive.Label>
      <SelectTrigger className="w-full">
        <SelectValue />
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
