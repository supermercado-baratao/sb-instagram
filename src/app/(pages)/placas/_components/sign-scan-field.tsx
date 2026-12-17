'use client'

import { CircleAlert, Plus, ScanBarcode } from 'lucide-react'
import { type FormEvent, type RefObject, useState, useTransition } from 'react'

import {
  CreateProductDialog,
  type CreateProductStart
} from '@/app/components/blocks/product/create-product-dialog'
import {
  type ProductChoice,
  ProductChoiceDialog
} from '@/app/components/blocks/product/product-choice-dialog'
import { ProductSuggestions } from '@/app/components/blocks/product/product-suggestions'
import {
  Autocomplete,
  AutocompleteInput
} from '@/app/components/ui/custom/autocomplete'
import { Button } from '@/app/components/ui/shadcn/button'
import { Field, FieldLabel } from '@/app/components/ui/shadcn/field'
import { useProductSuggestions } from '@/app/hooks/use-product-suggestions'
import { getCodeType, type Product } from '@/models/product/product'

import { lookupSignProduct } from './actions'

type SignScanFieldProps = {
  id: string
  inputRef: RefObject<HTMLInputElement | null>
  noEanImages: string[]
  disabled: boolean
  onAdd: (product: Product) => void
}

type LookupError =
  { kind: 'message'; message: string } | { kind: 'missing'; code: string }

export const SignScanField = ({
  id,
  inputRef,
  noEanImages,
  disabled,
  onAdd
}: SignScanFieldProps) => {
  const [error, setError] = useState<LookupError>()
  const [searching, startSearch] = useTransition()
  const [creating, setCreating] = useState<{
    initialLookup?: CreateProductStart
  }>()
  const [choice, setChoice] = useState<ProductChoice>()
  const [choosing, setChoosing] = useState(false)
  const suggestions = useProductSuggestions()
  const inputId = `${id}-code`
  const errorId = `${id}-error`

  // The field stays ready for the next code, which is how a scanner goes through a shelf
  const add = (product: Product) => {
    suggestions.close()
    suggestions.setQuery('')
    setError(undefined)
    onAdd(product)
  }

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const code = inputRef.current?.value ?? ''
    if (code.trim() === '') return
    suggestions.close()

    startSearch(async () => {
      const result = await lookupSignProduct(code)
      if (result.status === 'found') {
        add(result.product)
        return
      }
      if (result.status === 'choose') {
        setError(undefined)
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
      inputRef.current?.select()
    })
  }

  return (
    <>
      <form onSubmit={search} className="flex flex-col gap-2">
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor={inputId}>Bipe ou digite o código</FieldLabel>
          <div className="flex max-w-xl gap-2">
            <Autocomplete
              items={suggestions.suggestions}
              value={suggestions.query}
              onValueChange={(text, { reason }) => {
                if (reason !== 'item-press') {
                  suggestions.suggest(text)
                  return
                }
                const product = suggestions.suggestions.find(
                  (suggestion) => suggestion.id === text
                )
                if (product) add(product)
              }}
              open={suggestions.open}
              onOpenChange={suggestions.onOpenChange}
              itemToStringValue={(product: Product) => product.id}
              filter={null}
            >
              <AutocompleteInput
                ref={inputRef}
                id={inputId}
                autoComplete="off"
                spellCheck={false}
                placeholder="Código ou descrição"
                disabled={disabled}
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
              disabled={searching || disabled}
              focusableWhenDisabled
            >
              <ScanBarcode data-icon="inline-start" aria-hidden />
              Adicionar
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
          </Button>
        )}
      </form>
      <ProductChoiceDialog
        open={choosing}
        choice={choice}
        onOpenChange={setChoosing}
        onChoose={add}
        getFocusAfterChoice={() => inputRef.current}
      />
      <CreateProductDialog
        open={creating !== undefined}
        onOpenChange={(open) => {
          if (!open) setCreating(undefined)
        }}
        initialLookup={creating?.initialLookup}
        noEanImages={noEanImages}
        onSaved={add}
        getFocusAfterSave={() => inputRef.current}
        onOpenExisting={({ code, products }) => {
          if (products.length > 1) {
            setChoice({ code, products })
            setChoosing(true)
            return
          }
          add(products[0])
        }}
        openExistingLabel="Usar produto cadastrado"
        getFocusAfterOpen={() => inputRef.current}
      />
    </>
  )
}
