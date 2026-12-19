'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Accessibility } from '@dnd-kit/dom'
import { DragDropProvider, DragOverlay, PointerSensor } from '@dnd-kit/react'
import { cn } from 'cn'
import { ArrowLeft, ArrowRight, Eraser } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { ProductThumbnail } from '@/app/components/blocks/product/product-thumbnail'
import { Button } from '@/app/components/ui/shadcn/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import {
  ToggleGroup,
  ToggleGroupItem
} from '@/app/components/ui/shadcn/toggle-group'
import { getPhotoUrl } from '@/app/helpers/product-photo'
import {
  clearPageProducts,
  getSlotMoveTarget,
  getSlotRowTarget,
  moveSlot,
  type OfferPage,
  type OfferSlot,
  setSlot
} from '@/models/offer/offer'
import {
  getOfferThemeName,
  getPageTemplate,
  getPosterLayout,
  isPosterLayout,
  isPriceTagSize,
  type OfferTheme,
  type PosterLayoutConfig,
  posterLayouts,
  type PosterTemplate,
  priceTagSizes
} from '@/models/poster/poster'
import { getProductName, type Product } from '@/models/product/product'
import {
  findOfferCheck,
  type OfferChecks
} from '@/models/store-system/store-system'

import { ClearOfferButton } from './clear-offer-button'
import { CLEAR_NOTE } from './clear-offer-dialog'
import type { MoveTarget } from './move-product-button'
import { RemovePageButton } from './remove-page-button'
import { SlotField, type SlotKeyboardMove } from './slot-field'

// The forms take the poster's columns, so each one sits where its card does (#135). Fewer columns only
// where the fields would be too narrow to use
const slotGridColumns: Record<PosterLayoutConfig['columns'], string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 @md:grid-cols-2',
  3: 'grid-cols-1 @md:grid-cols-2 @lg:grid-cols-3',
  4: 'grid-cols-1 @md:grid-cols-2 @min-[44rem]:grid-cols-4'
}

// Counts the slots outside the poster too, which clearing also empties, so the number matches what leaves
const describeCleared = (productCount: number, outsideCount: number) => {
  const removed =
    productCount === 1
      ? 'O produto desta arte sai, com o preço'
      : `Os ${productCount} produtos desta arte saem, com os preços`
  if (outsideCount === 0) return `${removed}.`
  return outsideCount === 1
    ? `${removed}, incluindo o que está fora da arte.`
    : `${removed}, incluindo os ${outsideCount} que estão fora da arte.`
}

type PagePanelProps = {
  index: number
  pages: OfferPage[]
  theme: OfferTheme
  templates: PosterTemplate[]
  noEanImages: string[]
  photoVersion?: number
  // The last offer check, by product id (#155)
  checks?: OfferChecks
  onChange: (page: OfferPage) => void
  onPriceChange: (productId: string, priceInCents: number) => void
  // Set only with the store system on (#154)
  onStorePrice?: (productId: string, priceInCents: number) => void
  onProductSaved: (product: Product) => void
  onNotice: (message: string) => void
  onMove: (to: number) => void
  onMoveProduct: (position: number, target: MoveTarget) => void
  onCopyProduct: (position: number, target: MoveTarget) => void
  onRemove: () => void
}

export const PagePanel = ({
  index,
  pages,
  theme,
  templates,
  noEanImages,
  photoVersion,
  checks,
  onChange,
  onPriceChange,
  onStorePrice,
  onProductSaved,
  onNotice,
  onMove,
  onMoveProduct,
  onCopyProduct,
  onRemove
}: PagePanelProps) => {
  const id = `page-${index}`
  const page = pages[index]
  const pageCount = pages.length
  const template = getPageTemplate(templates, page.templateId)
  const slotGridClassName = cn(
    'grid gap-3',
    slotGridColumns[getPosterLayout(page.layout).columns]
  )
  // Each slot keeps its key when it moves, so a price being typed moves with its product
  const [slotKeys, setSlotKeys] = useState(() =>
    page.slots.map((_, position) => position)
  )
  const [moveNotice, setMoveNotice] = useState('')
  const slotGrid = useRef<HTMLUListElement>(null)
  const productCount = page.slots.filter((slot) => slot !== null).length
  const outsideCount = page.slots
    .slice(page.layout)
    .filter((slot) => slot !== null).length

  const renderSlot = (slot: OfferSlot, position: number) => (
    <li key={slotKeys[position]} className="@container/slot">
      <SlotField
        id={`${id}-slot-${position}`}
        dragId={slotKeys[position]}
        dragHintId={`${id}-drag-hint`}
        position={position}
        slot={slot}
        pages={pages}
        pageIndex={index}
        noEanImages={noEanImages}
        photoVersion={photoVersion}
        outside={position >= page.layout}
        check={slot ? findOfferCheck(checks, slot) : undefined}
        canMoveBefore={getSlotMoveTarget(page, position, 'before') !== null}
        canMoveAfter={getSlotMoveTarget(page, position, 'after') !== null}
        onChange={(next) => onChange(setSlot(page, position, next))}
        onPriceChange={onPriceChange}
        onStorePrice={onStorePrice}
        onMove={(direction) => {
          const to = getSlotMoveTarget(page, position, direction)
          if (to !== null) moveSlotTo(position, to, 'move-menu')
        }}
        onKeyboardMove={(move) => moveWithKeyboard(position, move)}
        onEmptied={() => focusNearEmptiedSlot(position)}
        onMoveToPage={(target) => onMoveProduct(position, target)}
        onCopyToPage={(target) => onCopyProduct(position, target)}
        onProductSaved={onProductSaved}
        onNotice={onNotice}
      />
    </li>
  )

  const moveWithKeyboard = (
    from: number,
    { axis, direction }: SlotKeyboardMove
  ) => {
    // The columns depend on the width, so only the grid on screen knows them
    const columns = slotGrid.current
      ? getComputedStyle(slotGrid.current).gridTemplateColumns.split(' ').length
      : 1
    const to =
      axis === 'row'
        ? getSlotRowTarget(page, from, direction, columns)
        : getSlotMoveTarget(page, from, direction)
    if (to !== null) moveSlotTo(from, to, 'drag')
  }

  const moveSlotTo = (
    from: number,
    to: number,
    control: 'drag' | 'move-menu'
  ) => {
    const moved = moveSlot(page, from, to)
    const product = page.slots[from]?.product
    if (moved === page || !product) return
    // React moves the slot's node, or remounts it across the poster's edge, which drops the focus,
    // so it goes back to the same control
    flushSync(() => {
      onChange(moved)
      setSlotKeys(slotKeys.with(from, slotKeys[to]).with(to, slotKeys[from]))
      setMoveNotice(
        `${getProductName(product)}: posição ${to + 1}${to < page.layout ? ` de ${page.layout}` : ', fora da arte'}.`
      )
    })
    document.querySelector<HTMLElement>(`#${id}-slot-${to}-${control}`)?.focus()
  }

  // An emptied slot past the layout leaves the screen with its own fields, so the focus goes to the
  // nearest product still out of the poster, or back to the poster's last slot (#121)
  const focusNearEmptiedSlot = (position: number) => {
    const outside = page.slots
      .map((slot, other) => (slot ? other : -1))
      .filter((other) => other >= page.layout && other !== position)
    const near = outside.find((other) => other > position) ?? outside.at(-1)
    const last = `${id}-slot-${page.layout - 1}`
    const target =
      near === undefined
        ? (document.querySelector<HTMLElement>(`#${last}-code`) ??
          document.querySelector<HTMLElement>(`#${last}-drag`))
        : document.querySelector<HTMLElement>(`#${id}-slot-${near}-drag`)
    target?.focus()
  }

  return (
    <div className="@container flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <Select
          items={templates.map(({ id: value, name }) => ({
            value,
            label: name
          }))}
          value={template?.id ?? null}
          onValueChange={(templateId) => {
            if (templateId) onChange({ ...page, templateId })
          }}
        >
          <div className="flex flex-col gap-2">
            <SelectPrimitive.Label className="w-fit text-sm font-medium">
              Modelo
            </SelectPrimitive.Label>
            <SelectTrigger
              className="min-w-40"
              aria-describedby={
                theme === 'store' ? undefined : `${id}-template-hint`
              }
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {templates.map(({ id: value, name }) => (
                <SelectItem key={value} value={value}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </div>
        </Select>

        <div className="flex flex-col gap-2">
          <p id={`${id}-layout`} className="text-sm font-medium">
            Produtos na arte
          </p>
          <ToggleGroup
            variant="outline"
            spacing={0}
            aria-labelledby={`${id}-layout`}
            value={[String(page.layout)]}
            onValueChange={([value]) => {
              const layout = Number(value)
              if (isPosterLayout(layout)) onChange({ ...page, layout })
            }}
          >
            {posterLayouts.map(({ id: layout }) => (
              <ToggleGroupItem key={layout} value={String(layout)}>
                {layout}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-2">
          <p id={`${id}-price-tag-size`} className="text-sm font-medium">
            Tamanho do preço
          </p>
          <ToggleGroup
            variant="outline"
            spacing={0}
            aria-labelledby={`${id}-price-tag-size`}
            value={[page.priceTagSize]}
            onValueChange={([priceTagSize]) => {
              if (isPriceTagSize(priceTagSize)) {
                onChange({ ...page, priceTagSize })
              }
            }}
          >
            {priceTagSizes.map(({ id: size, name }) => (
              <ToggleGroupItem
                key={size}
                value={size}
                className="max-sm:group-data-[spacing=0]/toggle-group:px-1"
              >
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {theme !== 'store' && (
          <p
            id={`${id}-template-hint`}
            className="-mt-2 basis-full text-sm text-muted-foreground"
          >
            O tema {getOfferThemeName(theme)} usa cores próprias. O modelo volta
            ao escolher Cores da loja.
          </p>
        )}

        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button
            variant="outline"
            size="sm"
            disabled={index === 0}
            focusableWhenDisabled
            onClick={() => onMove(index - 1)}
          >
            <ArrowLeft data-icon="inline-start" aria-hidden />
            Mover para antes
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={index === pageCount - 1}
            focusableWhenDisabled
            onClick={() => onMove(index + 1)}
          >
            Mover para depois
            <ArrowRight data-icon="inline-end" aria-hidden />
          </Button>
          <ClearOfferButton
            label="Limpar produtos da arte"
            size="sm"
            icon={Eraser}
            title={`Limpar os produtos da arte ${index + 1}?`}
            description={`${describeCleared(productCount, outsideCount)} As outras artes, a validade e os textos do destaque continuam. ${CLEAR_NOTE}`}
            disabled={productCount === 0}
            getNextField={() =>
              document.querySelector<HTMLElement>(`#${id}-slot-0-code`)
            }
            onConfirm={() => {
              onChange(clearPageProducts(page))
              onNotice(
                `Produtos da arte ${index + 1} limpos. Coloque os novos produtos e salve.`
              )
            }}
          />
          <RemovePageButton
            pageNumber={index + 1}
            productCount={productCount}
            disabled={pageCount === 1}
            onRemove={onRemove}
          />
        </div>
      </div>

      <p id={`${id}-drag-hint`} hidden>
        Arraste, ou use as setas do teclado, para mover o produto. O menu Mover
        faz o mesmo.
      </p>
      <p aria-live="polite" className="sr-only">
        {moveNotice}
      </p>
      <DragDropProvider
        // The handle has its own arrow keys and Portuguese texts, and these plugins bring English ones
        sensors={[PointerSensor]}
        plugins={(defaults) =>
          defaults.filter((plugin) => plugin !== Accessibility)
        }
        onDragEnd={({ canceled, operation }) => {
          if (canceled || !operation.source || !operation.target) return
          moveSlotTo(
            slotKeys.indexOf(Number(operation.source.id)),
            slotKeys.indexOf(Number(operation.target.id)),
            'drag'
          )
        }}
      >
        <ul ref={slotGrid} className={slotGridClassName}>
          {page.slots
            .slice(0, page.layout)
            .map((slot, position) => renderSlot(slot, position))}
        </ul>

        {/* Products past the layout stay on screen, so the store sees what the poster leaves out and can
          bring it back (#117). Empty slots there stay hidden, so a page that never held more products
          shows only its layout (#121) */}
        {outsideCount > 0 && (
          <section
            aria-labelledby={`${id}-outside`}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-1">
              <h3 id={`${id}-outside`} className="font-semibold">
                Fora da arte
              </h3>
              <p className="text-sm text-muted-foreground">
                Estes produtos não aparecem na arte. Arraste um produto para
                ela, ou escolha mais produtos na arte.
              </p>
            </div>
            <ul className={slotGridClassName}>
              {page.slots
                .slice(page.layout)
                .map((slot, offset) =>
                  slot ? renderSlot(slot, page.layout + offset) : null
                )}
            </ul>
          </section>
        )}
        <DragOverlay dropAnimation={null}>
          {(source) => {
            const product =
              page.slots[slotKeys.indexOf(Number(source.id))]?.product
            return product ? (
              // The overlay takes the size of the slot, so the card goes to the corner where the handle is
              <div className="@container size-full">
                <div className="flex size-full items-end @xl:justify-end">
                  <div className="flex w-72 max-w-full items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-lg">
                    <ProductThumbnail
                      src={
                        product.photo
                          ? getPhotoUrl(product.id, photoVersion)
                          : undefined
                      }
                    />
                    <p className="min-w-0 font-medium wrap-break-word">
                      {getProductName(product)}
                    </p>
                  </div>
                </div>
              </div>
            ) : null
          }}
        </DragOverlay>
      </DragDropProvider>
    </div>
  )
}
