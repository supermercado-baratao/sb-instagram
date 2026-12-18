'use client'

import { cn } from 'cn'
import { X } from 'lucide-react'

import { EditProductDialog } from '@/app/components/blocks/product/edit-product-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import { TableCell, TableRow } from '@/app/components/ui/shadcn/table'
import { getSignText, type Product } from '@/models/product/product'
import { getSignProfileName } from '@/models/sign/profile'
import type { SignItem, SignPriceSource } from '@/models/sign/sign-list'

import { CopiesField } from './copies-field'
import { SignPriceField } from './sign-price-field'
import { bannerOptions, SignSelect, styleOptions } from './sign-select'

// Base UI puts an id on the hidden input, not on the checkbox that takes the focus
export const getSignCheckboxSelector = (id: string, key: number) =>
  `[data-sign-checkbox="${CSS.escape(`${id}-${key}`)}"]`

export const getSignName = (sign: SignItem) => {
  const text = getSignText(sign.product)
  return [text.name, text.brand].filter(Boolean).join(' ')
}

type SignTableRowProps = {
  id: string
  signKey: number
  sign: SignItem
  priceSource: SignPriceSource | undefined
  checked: boolean
  previewed: boolean
  noEanImages: string[]
  photoVersion: number | undefined
  onCheckedChange: (checked: boolean) => void
  onPreview: () => void
  onChange: (changes: Partial<SignItem>) => void
  onRemove: () => void
  onProductSaved: (product: Product) => void
}

export const SignTableRow = ({
  id,
  signKey,
  sign,
  priceSource,
  checked,
  previewed,
  noEanImages,
  photoVersion,
  onCheckedChange,
  onPreview,
  onChange,
  onRemove,
  onProductSaved
}: SignTableRowProps) => {
  const { product } = sign
  const text = getSignText(product)
  const name = getSignName(sign)
  const rowId = `${id}-sign-${signKey}`

  return (
    <TableRow
      aria-labelledby={`${rowId}-name`}
      data-state={checked ? 'selected' : undefined}
      // Whatever the store works on shows in the preview, by keyboard or pointer
      onFocus={onPreview}
      onPointerDown={onPreview}
      className={cn(
        '*:align-top',
        previewed && 'outline-2 -outline-offset-2 outline-muted-foreground'
      )}
    >
      <TableCell className="pt-4">
        <Checkbox
          data-sign-checkbox={`${id}-${signKey}`}
          checked={checked}
          onCheckedChange={onCheckedChange}
          aria-label={`Selecionar a placa de ${name}`}
        />
      </TableCell>
      <TableCell className="whitespace-normal">
        <p id={`${rowId}-name`} className="font-medium wrap-break-word">
          {name}
        </p>
        <p className="text-xs text-muted-foreground">
          <span className="font-mono">{product.codes[0]}</span>
          {text.unit && ` · ${text.unit}`}
        </p>
        <p className="text-xs text-muted-foreground">
          <span className="sr-only">Perfil: </span>
          {getSignProfileName(sign.profile)}
        </p>
      </TableCell>
      <TableCell className="whitespace-normal">
        <SignPriceField
          id={`${rowId}-price`}
          productName={name}
          priceInCents={sign.priceInCents}
          source={priceSource}
          hideLabel
          onChange={(priceInCents) => onChange({ priceInCents })}
        />
      </TableCell>
      <TableCell>
        <SignSelect
          label={`Estilo de ${name}`}
          hideLabel
          value={sign.style}
          options={styleOptions}
          onChange={(style) => onChange({ style })}
        />
      </TableCell>
      <TableCell>
        {sign.style === 'promotion' ? (
          <SignSelect
            label={`Faixa de ${name}`}
            hideLabel
            value={sign.banner}
            options={bannerOptions}
            onChange={(banner) => onChange({ banner })}
          />
        ) : (
          <p className="flex h-8 items-center text-muted-foreground">
            <span aria-hidden>—</span>
            <span className="sr-only">Sem faixa</span>
          </p>
        )}
      </TableCell>
      <TableCell>
        <CopiesField
          id={`${rowId}-copies`}
          label={`Cópias de ${name}`}
          copies={sign.copies}
          onChange={(copies) => onChange({ copies })}
        />
      </TableCell>
      <TableCell>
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
      </TableCell>
    </TableRow>
  )
}
