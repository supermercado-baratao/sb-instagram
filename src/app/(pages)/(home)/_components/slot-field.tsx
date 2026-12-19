'use client'

import { useDraggable, useDroppable } from '@dnd-kit/react'
import { cn } from 'cn'
import { CircleAlert, GripVertical, Plus, Search, X } from 'lucide-react'
import { type FormEvent, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import {
  CreateProductDialog,
  type CreateProductStart
} from '@/app/components/blocks/product/create-product-dialog'
import { EditProductDialog } from '@/app/components/blocks/product/edit-product-dialog'
import {
  type ProductChoice,
  ProductChoiceDialog
} from '@/app/components/blocks/product/product-choice-dialog'
import { ProductSuggestions } from '@/app/components/blocks/product/product-suggestions'
import { ProductThumbnail } from '@/app/components/blocks/product/product-thumbnail'
import { showStoreSystemFailure } from '@/app/components/blocks/store-system/store-system-toast'
import {
  Autocomplete,
  AutocompleteInput
} from '@/app/components/ui/custom/autocomplete'
import { Badge } from '@/app/components/ui/shadcn/badge'
import { Button } from '@/app/components/ui/shadcn/button'
import { Field, FieldLabel } from '@/app/components/ui/shadcn/field'
import { getPhotoUrl } from '@/app/helpers/product-photo'
import { useProductSuggestions } from '@/app/hooks/use-product-suggestions'
import {
  findOtherPagesWithProduct,
  findProductPrice,
  formatPrice,
  getPageConflict,
  type OfferPage,
  type OfferSlot,
  type SlotMoveDirection
} from '@/models/offer/offer'
import { getProductName } from '@/models/product/product'
import {
  getCodeType,
  normalizeCodes,
  type Product
} from '@/models/product/product'
import type { OfferCheckItem } from '@/models/store-system/store-system'

import { findStorePriceAction, lookupSlotProduct } from './actions'
import { MoveProductButton, type MoveTarget } from './move-product-button'
import {
  type CodeSwap,
  getCheckId,
  getSwapButtonId,
  OfferCheckStatus
} from './offer-check-status'
import { PriceField } from './price-field'

export type SlotKeyboardMove = {
  axis: 'column' | 'row'
  direction: SlotMoveDirection
}

const keyboardMoves: Partial<Record<string, SlotKeyboardMove>> = {
  ArrowLeft: { axis: 'column', direction: 'before' },
  ArrowRight: { axis: 'column', direction: 'after' },
  ArrowUp: { axis: 'row', direction: 'before' },
  ArrowDown: { axis: 'row', direction: 'after' }
}

type SlotFieldProps = {
  id: string
  // Follows the slot when it moves, unlike its position
  dragId: number
  dragHintId: string
  position: number
  slot: OfferSlot
  pages: OfferPage[]
  pageIndex: number
  noEanImages: string[]
  photoVersion?: number
  // Past the page layout, so the poster leaves it out (#117)
  outside: boolean
  // The offer check that still stands for the slot's product and price (#155)
  check?: OfferCheckItem
  // How far the slot can move, given the slots the page layout shows
  canMoveBefore: boolean
  canMoveAfter: boolean
  onChange: (slot: OfferSlot) => void
  onPriceChange: (productId: string, priceInCents: number) => void
  // Set only with the store system on (#154)
  onStorePrice?: (productId: string, priceInCents: number) => void
  onMove: (direction: SlotMoveDirection) => void
  onKeyboardMove: (move: SlotKeyboardMove) => void
  onEmptied: () => void
  onMoveToPage: (target: MoveTarget) => void
  onCopyToPage: (target: MoveTarget) => void
  onProductSaved: (product: Product) => void
  onNotice: (message: string) => void
}

type LookupError =
  { kind: 'message'; message: string } | { kind: 'missing'; code: string }

export const SlotField = ({
  id,
  dragId,
  dragHintId,
  position,
  slot,
  pages,
  pageIndex,
  noEanImages,
  photoVersion,
  outside,
  check,
  canMoveBefore,
  canMoveAfter,
  onChange,
  onPriceChange,
  onStorePrice,
  onMove,
  onKeyboardMove,
  onEmptied,
  onMoveToPage,
  onCopyToPage,
  onProductSaved,
  onNotice
}: SlotFieldProps) => {
  const [error, setError] = useState<LookupError>()
  const [focusPrice, setFocusPrice] = useState(false)
  const [priceBrought, setPriceBrought] = useState(false)
  const [storePrice, setStorePrice] = useState<{
    productId: string
    priceInCents: number
  }>()
  const [searching, startSearch] = useTransition()
  // Holds the code the dialog starts from, if any, while it is open
  const [creating, setCreating] = useState<{
    initialLookup?: CreateProductStart
  }>()
  const [choice, setChoice] = useState<ProductChoice>()
  const [choosing, setChoosing] = useState(false)
  // A code the offer check suggests in place of one the store's system doesn't know (#155)
  // Kept after closing, so the dialog closes with what it showed and returns the focus
  const [swap, setSwap] = useState<CodeSwap>()
  const [swapping, setSwapping] = useState(false)
  const codeInput = useRef<HTMLInputElement>(null)
  const suggestions = useProductSuggestions()
  const { ref: dropReference, isDropTarget } = useDroppable({ id: dragId })
  const {
    ref: dragReference,
    handleRef,
    isDragSource
  } = useDraggable({ id: dragId, disabled: !slot })
  const dropClassName =
    isDropTarget && !isDragSource && 'ring-3 ring-muted-foreground'
  // Only for screen readers: on screen, the slot's place in the grid already tells it apart (#135)
  const label = `Produto ${position + 1}`
  const priceId = `${id}-price`

  // The product is already in, so a slow or absent system never holds the next scan (#154)
  const fillStorePrice = async (product: Product) => {
    if (!onStorePrice) return
    const productId = product.id
    const result = await findStorePriceAction(productId)
    if (result.status === 'missing') return
    if (result.status === 'error') {
      showStoreSystemFailure(result.message, 'warning')
      return
    }
    // What was typed meanwhile wins, even a price not finished yet ("12,")
    const input = document.querySelector<HTMLInputElement>(
      `#${CSS.escape(priceId)}`
    )
    if (input && input.value.trim() !== '') return
    flushSync(() => {
      setStorePrice({ productId, priceInCents: result.priceInCents })
      onStorePrice(productId, result.priceInCents)
    })
    // Typing replaces it, like a price brought from another page
    if (input && document.activeElement === input) input.select()
    // A value changed under the focus isn't announced, and the next key would replace it unheard
    onNotice(
      `Preço de ${getProductName(product)} preenchido pelo sistema da loja: R$ ${formatPrice(result.priceInCents)}.`
    )
  }

  // Returns whether the product went in, since a product the page already has stays out
  const placeProduct = (product: Product) => {
    suggestions.close()
    suggestions.setQuery('')
    const conflict = getPageConflict(pages[pageIndex], product)
    if (conflict === 'same-product') {
      setError({
        kind: 'message',
        message: `${getProductName(product)} já está nesta arte.`
      })
      return false
    }
    setError(undefined)
    // The product keeps one price across the offer (#93), so it comes with the price it has elsewhere
    const priceInCents = findProductPrice(pages, product.id)
    setPriceBrought(priceInCents > 0)
    onChange({ product, priceInCents })
    if (priceInCents === 0) void fillStorePrice(product)
    if (conflict === 'shared-code') {
      toast.dismiss()
      toast.warning(
        `A arte ${pageIndex + 1} já tem outro produto com um código de ${getProductName(product)}.`,
        { duration: 10_000 }
      )
    }
    return true
  }

  // The price only exists once the product went in
  const getPriceInput = () =>
    document.querySelector<HTMLElement>(`#${CSS.escape(priceId)}`) ??
    codeInput.current

  // An empty slot past the layout isn't rendered, so it has no code field to take the focus
  const focusEmptiedSlot = () => {
    if (codeInput.current) codeInput.current.focus()
    else onEmptied()
  }

  const moveToPage = (target: MoveTarget) => {
    // The product that comes in a trade must not take the focus from a scan that is long gone
    setFocusPrice(false)
    setPriceBrought(false)
    const emptiesSlot =
      target.kind === 'new-page' ||
      pages[target.to.page].slots[target.to.position] === null
    flushSync(() => onMoveToPage(target))
    if (emptiesSlot) focusEmptiedSlot()
  }

  const dialog = (
    <>
      <ProductChoiceDialog
        open={choosing}
        choice={choice}
        onOpenChange={setChoosing}
        onChoose={(product) => {
          // The dialog moves the focus to the price once it closes
          setFocusPrice(false)
          placeProduct(product)
        }}
        getFocusAfterChoice={getPriceInput}
      />
      <CreateProductDialog
        open={creating !== undefined}
        onOpenChange={(open) => {
          if (!open) setCreating(undefined)
        }}
        initialLookup={creating?.initialLookup}
        noEanImages={noEanImages}
        onSaved={(product, outcome) => {
          // The dialog moves the focus to the price once it closes
          setFocusPrice(false)
          const placed = placeProduct(product)
          if (placed && outcome === 'unchanged') {
            onNotice(
              `${getProductName(product)} já estava cadastrado, e nenhum dado mudou.`
            )
          }
        }}
        getFocusAfterSave={getPriceInput}
        onOpenExisting={({ code, products }) => {
          if (products.length > 1) {
            setChoice({ code, products })
            setChoosing(true)
            return
          }
          // The dialog moves the focus to the price once it closes
          setFocusPrice(false)
          placeProduct(products[0])
        }}
        openExistingLabel="Usar produto cadastrado"
        getFocusAfterOpen={getPriceInput}
      />
    </>
  )

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = codeInput.current?.value ?? ''
    suggestions.close()

    startSearch(async () => {
      const result = await lookupSlotProduct(code)
      if (result.status === 'found') {
        // A scan fills the slot and the price is the next thing to type
        setFocusPrice(placeProduct(result.product))
        return
      }
      if (result.status === 'choose') {
        setError(undefined)
        // Closing without a choice must not leave the code for the next scan to append to
        suggestions.setQuery('')
        setChoice({ code: result.code, products: result.products })
        setChoosing(true)
        return
      }
      setError(
        result.status === 'missing'
          ? { kind: 'missing', code: result.code }
          : { kind: 'message', message: result.message }
      )
      // A scanner types the next code where the cursor is, so the wrong one must be replaced
      codeInput.current?.select()
    })
  }

  if (!slot) {
    const errorId = `${id}-error`
    return (
      <>
        <form
          ref={dropReference}
          onSubmit={search}
          className={cn(
            'flex h-full flex-col gap-2 rounded-lg border border-dashed border-border p-3',
            outside && 'bg-muted/50',
            dropClassName
          )}
        >
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={`${id}-code`} className="sr-only">
              {label}
            </FieldLabel>
            <div className="flex gap-2">
              <Autocomplete
                items={suggestions.suggestions}
                value={suggestions.query}
                onValueChange={(text, { reason }) => {
                  // Covers a click, Enter on the highlighted item and a drag onto it, which fires no click
                  if (reason !== 'item-press') {
                    suggestions.suggest(text)
                    return
                  }
                  const product = suggestions.suggestions.find(
                    ({ id }) => id === text
                  )
                  if (!product) return
                  // Like a scan, the price is the next thing to type
                  setFocusPrice(placeProduct(product))
                }}
                open={suggestions.open}
                onOpenChange={suggestions.onOpenChange}
                itemToStringValue={(product: Product) => product.id}
                filter={null}
              >
                <AutocompleteInput
                  ref={codeInput}
                  id={`${id}-code`}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Código ou descrição"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="font-mono placeholder:font-sans"
                />
                <ProductSuggestions
                  suggestions={suggestions.suggestions}
                  suggesting={suggestions.suggesting}
                />
              </Autocomplete>
              <Button
                type="submit"
                variant="outline"
                size="icon"
                disabled={searching}
                focusableWhenDisabled
                aria-label={`Buscar ${label.toLowerCase()}`}
              >
                <Search aria-hidden />
              </Button>
            </div>
          </Field>
          <div aria-live="polite">
            {error && (
              <p
                id={errorId}
                className="flex items-start gap-1.5 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {error.kind === 'message' ? (
                  error.message
                ) : (
                  <span>
                    Código {error.code} não cadastrado.{' '}
                    <Button
                      variant="link"
                      className="h-auto p-0 text-destructive"
                      onClick={() =>
                        setCreating({
                          initialLookup: {
                            status: 'new',
                            code: error.code,
                            codeType: getCodeType(error.code)
                          }
                        })
                      }
                    >
                      Cadastrar produto
                      <span className="sr-only"> ({label})</span>
                    </Button>
                  </span>
                )}
              </p>
            )}
          </div>
          {error?.kind !== 'missing' && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => setCreating({})}
            >
              <Plus data-icon="inline-start" aria-hidden />
              Cadastrar produto
              <span className="sr-only"> ({label})</span>
            </Button>
          )}
        </form>
        {dialog}
      </>
    )
  }

  const { product, priceInCents } = slot

  return (
    <>
      <div
        ref={(element) => {
          dropReference(element)
          dragReference(element)
        }}
        role="group"
        aria-label={label}
        className={cn(
          'flex h-full flex-col gap-3 rounded-lg border border-border p-3 @xl/slot:flex-row @xl/slot:gap-6',
          outside ? 'border-dashed bg-muted/50' : 'bg-card',
          isDragSource && 'opacity-50',
          dropClassName
        )}
      >
        <div className="flex min-w-0 flex-wrap items-start gap-3 @xl/slot:flex-1">
          <ProductThumbnail
            size="lg"
            src={
              product.photo ? getPhotoUrl(product.id, photoVersion) : undefined
            }
            imageClassName={outside ? 'opacity-50 grayscale' : undefined}
          />
          <div className="order-last flex min-w-0 basis-full flex-col @2xs/slot:order-0 @2xs/slot:flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 font-mono text-xs wrap-break-word text-muted-foreground">
                <span className="sr-only">Código </span>
                {product.codes[0]}
              </p>
              {outside && <Badge variant="outline">Fora da arte</Badge>}
            </div>
            <p className="font-medium wrap-break-word">
              {getProductName(product)}
            </p>
            {product.unit && (
              <p className="text-sm text-muted-foreground">{product.unit}</p>
            )}
          </div>
          <div className="ml-auto flex gap-1">
            <EditProductDialog
              product={product}
              photoVersion={photoVersion}
              noEanImages={noEanImages}
              onSaved={onProductSaved}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Tirar ${getProductName(product)} da arte`}
              onClick={() => {
                // The button goes away with the product, so focus moves to the slot's code field
                flushSync(() => onChange(null))
                focusEmptiedSlot()
              }}
            >
              <X aria-hidden />
            </Button>
          </div>
          {check && (
            <div className="order-last basis-full">
              <OfferCheckStatus
                slotId={id}
                check={check}
                onSwap={(next) => {
                  setSwap(next)
                  setSwapping(true)
                }}
              />
            </div>
          )}
        </div>
        <div className="mt-auto flex flex-col gap-3 @xl/slot:mt-0 @xl/slot:w-72 @xl/slot:shrink-0">
          <PriceField
            // A new product in the slot starts its own price
            key={product.id}
            id={priceId}
            productName={getProductName(product)}
            priceInCents={priceInCents}
            autoFocus={focusPrice}
            selectOnFocus={priceBrought}
            required={!outside}
            otherPages={findOtherPagesWithProduct(pages, product.id, pageIndex)}
            fromStore={
              storePrice?.productId === product.id &&
              storePrice.priceInCents === priceInCents
            }
            checkId={check && getCheckId(id)}
            onChange={(cents) => onPriceChange(product.id, cents)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              ref={handleRef}
              id={`${id}-drag`}
              variant="outline"
              size="icon-sm"
              aria-label={`Arrastar ${getProductName(product)}`}
              aria-describedby={dragHintId}
              className="cursor-grab touch-none"
              // The sensor prevents the press, which would leave the focus, and the arrows, elsewhere
              onPointerDown={(event) => event.currentTarget.focus()}
              onKeyDown={(event) => {
                const move = keyboardMoves[event.key]
                // With a modifier, the arrows are shortcuts of the browser, such as Alt+Left
                const { altKey, ctrlKey, metaKey, shiftKey } = event
                if (!move || altKey || ctrlKey || metaKey || shiftKey) return
                // The arrows would scroll the page too
                event.preventDefault()
                onKeyboardMove(move)
              }}
            >
              <GripVertical aria-hidden />
            </Button>
            <MoveProductButton
              id={`${id}-move-menu`}
              canMoveBefore={canMoveBefore}
              canMoveAfter={canMoveAfter}
              onMoveInPage={onMove}
              product={product}
              pages={pages}
              from={{ page: pageIndex, position }}
              onMove={moveToPage}
              onCopy={onCopyToPage}
            />
          </div>
        </div>
      </div>
      {dialog}
      {/* Past the dialogs an empty slot has too, so they keep their place when the slot fills: one
          closing then isn't remounted, which would lose the focus it returns */}
      {swap && (
        <EditProductDialog
          product={product}
          codes={normalizeCodes(
            product.codes.map((code) => (code === swap.from ? swap.to : code))
          )}
          description={`O código ${swap.from} foi trocado por ${swap.to}. Confira e salve: as alterações valem para toda a oferta e para o cadastro do produto.`}
          photoVersion={photoVersion}
          noEanImages={noEanImages}
          open={swapping}
          onOpenChange={setSwapping}
          onSaved={onProductSaved}
          getFocusAfterSave={getPriceInput}
          getFocusAfterClose={() =>
            document.querySelector<HTMLElement>(
              `#${CSS.escape(getSwapButtonId(id, swap))}`
            )
          }
        />
      )}
    </>
  )
}
