'use client'

import { cn } from 'cn'
import { CopyPlus, Ellipsis, Pencil, X } from 'lucide-react'
import { useRef, useState } from 'react'

import { EditProductDialog } from '@/app/components/blocks/product/edit-product-dialog'
import { Button } from '@/app/components/ui/shadcn/button'
import { Checkbox } from '@/app/components/ui/shadcn/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/app/components/ui/shadcn/dropdown-menu'
import { TableCell, TableRow } from '@/app/components/ui/shadcn/table'
import { getSignText, type Product } from '@/models/product/product'
import {
  getSignKind,
  getSignKindChanges,
  type SignSizeId,
  signSizes
} from '@/models/sign/sign'
import type { SignItem, SignPriceSource } from '@/models/sign/sign-list'

import { CopiesField } from './copies-field'
import { SignPriceField } from './sign-price-field'
import { kindOptions, SignSelect } from './sign-select'

// Base UI puts an id on the hidden input, not on the checkbox that takes the focus
export const getSignCheckboxSelector = (id: string, key: number) =>
  `[data-sign-checkbox="${CSS.escape(`${id}-${key}`)}"]`

export const getSignName = (sign: SignItem) => {
  const text = getSignText(sign.product)
  return [text.name, text.brand].filter(Boolean).join(' ')
}

export const getSignPriceId = (id: string, key: number) =>
  `${id}-sign-${key}-price`

// The group's title has the measures, which would be cut off in the column
const sizeOptions = signSizes.map(({ id, name }) => ({
  value: id,
  label: id === 'faixa' ? name.split(',', 1)[0] : name
}))

type SignTableRowProps = {
  id: string
  signKey: number
  sign: SignItem
  // Left out when the brand has a single template
  templateName?: string
  priceSource: SignPriceSource | undefined
  checked: boolean
  previewed: boolean
  noEanImages: string[]
  photoVersion: number | undefined
  onCheckedChange: (checked: boolean) => void
  onPreview: () => void
  onChange: (changes: Partial<SignItem>) => void
  onDuplicate: (size: SignSizeId) => void
  onRemove: () => void
  onProductSaved: (product: Product) => void
}

export const SignTableRow = ({
  id,
  signKey,
  sign,
  templateName,
  priceSource,
  checked,
  previewed,
  noEanImages,
  photoVersion,
  onCheckedChange,
  onPreview,
  onChange,
  onDuplicate,
  onRemove,
  onProductSaved
}: SignTableRowProps) => {
  const { product } = sign
  const [editing, setEditing] = useState(false)
  const menuTrigger = useRef<HTMLButtonElement>(null)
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
        {(sign.profile || templateName) && (
          <p className="text-xs text-muted-foreground">
            {sign.profile && (
              <>
                <span className="sr-only">Perfil: </span>
                {sign.profile.name}
              </>
            )}
            {sign.profile && templateName && ' · '}
            {templateName}
          </p>
        )}
      </TableCell>
      <TableCell className="whitespace-normal">
        <SignPriceField
          id={getSignPriceId(id, signKey)}
          productName={name}
          priceInCents={sign.priceInCents}
          source={priceSource}
          hideLabel
          onChange={(priceInCents) => onChange({ priceInCents })}
        />
      </TableCell>
      <TableCell>
        <SignSelect
          label={`Tamanho de ${name}`}
          hideLabel
          value={sign.size}
          options={sizeOptions}
          onChange={(size) => {
            if (size !== sign.size) onChange({ size })
          }}
        />
      </TableCell>
      <TableCell>
        <SignSelect
          label={`Estilo de ${name}`}
          hideLabel
          value={getSignKind(sign)}
          options={kindOptions}
          onChange={(kind) => onChange(getSignKindChanges(kind))}
        />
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
          <DropdownMenu>
            <DropdownMenuTrigger
              ref={menuTrigger}
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Ações da placa de ${name}`}
                />
              }
            >
              <Ellipsis aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-auto"
              // Unmounting after its exit animation, the menu would take the focus from the dialog
              finalFocus={() => !editing}
            >
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <Pencil aria-hidden />
                Editar produto…
              </DropdownMenuItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <CopyPlus aria-hidden />
                  Duplicar em outro tamanho
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {signSizes
                    .filter((size) => size.id !== sign.size)
                    .map((size) => (
                      <DropdownMenuItem
                        key={size.id}
                        onClick={() => onDuplicate(size.id)}
                      >
                        {size.name}
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
          <EditProductDialog
            open={editing}
            onOpenChange={setEditing}
            getFocusAfterSave={() => menuTrigger.current}
            getFocusAfterClose={() => menuTrigger.current}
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
