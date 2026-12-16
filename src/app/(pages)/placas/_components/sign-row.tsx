'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { cn } from 'cn'
import { X } from 'lucide-react'
import { useState } from 'react'

import { EditProductDialog } from '@/app/components/blocks/product/edit-product-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { Field, FieldLabel } from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { getSignText, type Product } from '@/models/product/product'
import { signBanners, signSizes, signStyles } from '@/models/sign/sign'
import {
  SIGN_MAX_COPIES,
  type SignItem,
  type SignPriceSource
} from '@/models/sign/sign-list'

import { SignPriceField } from './sign-price-field'

type SignSelectProps<T extends string> = {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

const SignSelect = <T extends string>({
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

type CopiesFieldProps = {
  id: string
  copies: number
  onChange: (copies: number) => void
}

// Keeps what is typed, so the field can be cleared before typing another number
const CopiesField = ({ id, copies, onChange }: CopiesFieldProps) => {
  const [text, setText] = useState(String(copies))

  return (
    <Field>
      <FieldLabel htmlFor={id}>Cópias</FieldLabel>
      <Input
        id={id}
        type="number"
        min={1}
        max={SIGN_MAX_COPIES}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          const next = event.target.valueAsNumber
          if (
            Number.isSafeInteger(next) &&
            next >= 1 &&
            next <= SIGN_MAX_COPIES
          ) {
            onChange(next)
          }
        }}
        onBlur={() => setText(String(copies))}
      />
    </Field>
  )
}

const styleOptions = signStyles.map(({ id, name }) => ({
  value: id,
  label: name
}))

const bannerOptions = signBanners.map((banner) => ({
  value: banner,
  label: banner
}))

const sizeOptions = signSizes.map(({ id, name }) => ({
  value: id,
  label: name
}))

type SignRowProps = {
  id: string
  number: number
  sign: SignItem
  priceSource: SignPriceSource | undefined
  selected: boolean
  noEanImages: string[]
  photoVersion: number | undefined
  onSelect: () => void
  onChange: (changes: Partial<SignItem>) => void
  onRemove: () => void
  onProductSaved: (product: Product) => void
}

export const SignRow = ({
  id,
  number,
  sign,
  priceSource,
  selected,
  noEanImages,
  photoVersion,
  onSelect,
  onChange,
  onRemove,
  onProductSaved
}: SignRowProps) => {
  const { product } = sign
  const text = getSignText(product)
  const name = [text.name, text.brand].filter(Boolean).join(' ')

  return (
    <li
      aria-labelledby={`${id}-name`}
      // Whatever the store works on shows in the preview, by keyboard or pointer
      onFocus={onSelect}
      onPointerDown={onSelect}
      className={cn(
        'flex flex-col gap-4 rounded-lg border border-border bg-card p-4',
        selected && 'ring-3 ring-muted-foreground'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-mono text-xs text-muted-foreground">
            <span className="sr-only">Placa {number}, código </span>
            {product.codes[0]}
          </p>
          <h3 id={`${id}-name`} className="font-medium wrap-break-word">
            {name}
          </h3>
          {text.unit && (
            <p className="text-sm text-muted-foreground">{text.unit}</p>
          )}
        </div>
        <div className="flex gap-1">
          <EditProductDialog
            product={product}
            photoVersion={photoVersion}
            noEanImages={noEanImages}
            onSaved={onProductSaved}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remover a placa de ${name}`}
            onClick={onRemove}
          >
            <X aria-hidden />
          </Button>
        </div>
      </div>
      <div className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-[8rem_9rem_minmax(0,1fr)_6rem]">
        <SignPriceField
          id={`${id}-price`}
          productName={name}
          priceInCents={sign.priceInCents}
          source={priceSource}
          onChange={(priceInCents) => onChange({ priceInCents })}
        />
        <SignSelect
          label="Estilo"
          value={sign.style}
          options={styleOptions}
          onChange={(style) => onChange({ style })}
        />
        <SignSelect
          label="Tamanho"
          value={sign.size}
          options={sizeOptions}
          onChange={(size) => onChange({ size })}
        />
        <CopiesField
          id={`${id}-copies`}
          copies={sign.copies}
          onChange={(copies) => onChange({ copies })}
        />
        {sign.style === 'promotion' && (
          <SignSelect
            label="Faixa"
            value={sign.banner}
            options={bannerOptions}
            onChange={(banner) => onChange({ banner })}
            className="@3xl:col-start-2"
          />
        )}
      </div>
    </li>
  )
}
