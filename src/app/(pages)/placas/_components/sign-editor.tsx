'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Printer, Save } from 'lucide-react'
import { useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { SignSheet } from '@/app/components/blocks/sign/sign-sheet'
import { showStoreSystemFailure } from '@/app/components/blocks/store-system/store-system-toast'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import { formatPrice, type OfferItem } from '@/models/offer/offer'
import { getPageTemplate, type PosterTemplate } from '@/models/poster/poster'
import { getSignText, type Product } from '@/models/product/product'
import type { SaveVersion } from '@/models/save-version/save-version'
import { getSignSize, getSignsPerSheet } from '@/models/sign/sign'
import {
  createOfferSigns,
  createSign,
  DEFAULT_SIGN,
  describeSheetCount,
  findSignWithoutPrice,
  isSameSignList,
  type OfferSignLook,
  type SignItem,
  type SignList,
  type SignPriceSource,
  toStoredSignList
} from '@/models/sign/sign-list'

import { findSignPriceAction, saveSignListAction } from './actions'
import { AddFromOfferDialog } from './add-from-offer-dialog'
import { SignRow } from './sign-row'
import { SignScanField } from './sign-scan-field'

export const SIGNS_PDF_PATH = '/placas/placas.pdf'

// A client-only key follows each sign, so a removed one never hands its fields' state to the next
type EditorSign = SignItem & { key: number }

type EditorList = Omit<SignList, 'signs'> & { signs: EditorSign[] }

const toSignList = ({ signs, ...list }: EditorList): SignList => ({
  ...list,
  signs: signs.map(
    ({ product, priceInCents, style, banner, size, copies }) => ({
      product,
      priceInCents,
      style,
      banner,
      size,
      copies
    })
  )
})

const withKeys = (list: SignList): EditorList => ({
  ...list,
  signs: list.signs.map((sign, index) => ({ ...sign, key: index }))
})

const describeOfferSigns = (added: number, skipped: number) => {
  const signs =
    added === 1
      ? '1 placa adicionada da oferta.'
      : `${added} placas adicionadas da oferta.`
  if (skipped === 0) return signs
  return skipped === 1
    ? `${signs} 1 produto já estava na lista.`
    : `${signs} ${skipped} produtos já estavam na lista.`
}

type SignEditorProps = {
  templates: PosterTemplate[]
  initialList: SignList
  // What the editor opened, sent with each save so it never undoes another one (#169)
  version: SaveVersion
  noEanImages: string[]
}

export const SignEditor = ({
  templates,
  initialList,
  version: initialVersion,
  noEanImages
}: SignEditorProps) => {
  const id = useId()
  const [list, setList] = useState(() => withKeys(initialList))
  const [savedList, setSavedList] = useState(initialList)
  const [version, setVersion] = useState(initialVersion)
  const { reloading, showConflict, conflictDialog } =
    useSaveConflict('das placas')
  const [selectedKey, setSelectedKey] = useState<number>()
  const [priceSources, setPriceSources] = useState(
    new Map<number, SignPriceSource>()
  )
  const [photoVersion, setPhotoVersion] = useState<number>()
  const [status, setStatus] = useState('')
  const [saving, startSave] = useTransition()
  const nextKey = useRef(initialList.signs.length)
  const scanInput = useRef<HTMLInputElement>(null)
  const dirty = !isSameSignList(toSignList(list), savedList)
  useUnsavedChangesWarning(dirty && !reloading)

  const template = getPageTemplate(templates, list.templateId)
  const selected =
    list.signs.find(({ key }) => key === selectedKey) ?? list.signs[0]
  const copyCount = list.signs.reduce((total, { copies }) => total + copies, 0)
  const missingPrice = findSignWithoutPrice(list.signs) !== -1
  const printHint = (() => {
    if (list.signs.length === 0) return 'Adicione placas para imprimir.'
    if (missingPrice) return 'Digite o preço de todas as placas para imprimir.'
    if (dirty) return 'Salve as alterações para imprimir.'
  })()

  const updateSign = (key: number, changes: Partial<SignItem>) =>
    setList((current) => ({
      ...current,
      signs: current.signs.map((sign) =>
        sign.key === key ? { ...sign, ...changes } : sign
      )
    }))

  // A product keeps one price on every sign, whatever the size, like in the offer (#93)
  const setProductPrice = (productId: string, priceInCents: number) =>
    setList((current) => ({
      ...current,
      signs: current.signs.map((sign) =>
        sign.product.id === productId ? { ...sign, priceInCents } : sign
      )
    }))

  const setPriceSource = (key: number, source?: SignPriceSource) =>
    setPriceSources((current) => {
      const next = new Map(current)
      if (source) next.set(key, source)
      else next.delete(key)
      return next
    })

  const fillPrice = async (key: number, product: Product) => {
    const result = await findSignPriceAction(product.id)
    if (result.status === 'missing') return
    if (result.status === 'error') {
      showStoreSystemFailure(result.message, 'warning')
      return
    }
    const { priceInCents, source } = result.price
    let filled = false
    // What was typed meanwhile wins
    flushSync(() => {
      setList((current) => {
        const sign = current.signs.find((candidate) => candidate.key === key)
        if (!sign || sign.priceInCents > 0) return current
        filled = true
        return {
          ...current,
          signs: current.signs.map((candidate) =>
            candidate.product.id === product.id
              ? { ...candidate, priceInCents }
              : candidate
          )
        }
      })
    })
    if (!filled) return
    setPriceSource(key, source)
    setStatus(
      `Preço de ${product.description} preenchido: R$ ${formatPrice(priceInCents)}.`
    )
  }

  const addSign = (product: Product) => {
    const key = nextKey.current
    nextKey.current += 1
    const priced = list.signs.find(
      (sign) => sign.product.id === product.id && sign.priceInCents > 0
    )
    const sign = {
      ...createSign(product, list.signs.at(-1)),
      priceInCents: priced?.priceInCents ?? 0,
      key
    }
    setList((current) => ({ ...current, signs: [...current.signs, sign] }))
    setSelectedKey(key)
    setStatus(`Placa de ${product.description} adicionada.`)
    if (!priced) void fillPrice(key, product)
  }

  const addFromOffer = (items: OfferItem[], look: OfferSignLook) => {
    toast.dismiss()
    if (items.length === 0) {
      toast.info('A oferta salva não tem produtos nas artes.')
      return
    }
    const { signs, skipped } = createOfferSigns(items, list.signs, look)
    if (signs.length === 0) {
      toast.info('Todos os produtos da oferta já estão na lista.')
      return
    }
    const added = signs.map((sign) => {
      const key = nextKey.current
      nextKey.current += 1
      return { ...sign, key }
    })
    setList((current) => ({ ...current, signs: [...current.signs, ...added] }))
    setPriceSources((current) => {
      const next = new Map(current)
      for (const { key, priceInCents } of added) {
        if (priceInCents > 0) next.set(key, 'offer')
      }
      return next
    })
    setSelectedKey(added[0]?.key)
    toast.success(describeOfferSigns(added.length, skipped))
  }

  const removeSign = (sign: EditorSign) => {
    // The row goes away with the button that had focus, so it moves to the code field
    flushSync(() => {
      setList((current) => ({
        ...current,
        signs: current.signs.filter(({ key }) => key !== sign.key)
      }))
    })
    setPriceSource(sign.key)
    setStatus(`Placa de ${sign.product.description} removida.`)
    scanInput.current?.focus()
  }

  // The product was saved at once, so every sign of it changes without turning the list unsaved
  const replaceProduct = (product: Product) => {
    const replace = <T extends SignItem>(signs: T[]) =>
      signs.map((sign) =>
        sign.product.id === product.id ? { ...sign, product } : sign
      )
    setList((current) => ({ ...current, signs: replace(current.signs) }))
    setSavedList((current) => ({ ...current, signs: replace(current.signs) }))
    setPhotoVersion(Date.now())
  }

  const save = () => {
    const requested = toSignList(list)
    startSave(async () => {
      const result = await saveSignListAction(
        toStoredSignList(requested),
        version
      )
      if (result.status === 'conflict') {
        showConflict(result.savedAt)
        return
      }
      if (result.status === 'error') {
        // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
        toast.error(result.message, { duration: Infinity })
        return
      }
      setSavedList(requested)
      setVersion(result.version)
      toast.success('Placas salvas.')
    })
  }

  const previewSize = selected && getSignSize(selected.size)

  return (
    <div className="flex flex-col gap-8">
      {conflictDialog}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Placas</h1>
          <p className="text-muted-foreground">
            Placas de preço para imprimir em folhas A4.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={save}
              disabled={saving || !dirty}
              focusableWhenDisabled
            >
              {saving ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Save data-icon="inline-start" aria-hidden />
              )}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
            {printHint ? (
              <Button
                variant="outline"
                disabled
                focusableWhenDisabled
                aria-describedby={`${id}-print-hint`}
              >
                <Printer data-icon="inline-start" aria-hidden />
                Imprimir placas
              </Button>
            ) : (
              <a
                href={SIGNS_PDF_PATH}
                target="_blank"
                rel="noreferrer"
                aria-describedby={`${id}-print-hint`}
                className={buttonVariants({ variant: 'outline' })}
              >
                <Printer data-icon="inline-start" aria-hidden />
                Imprimir placas
              </a>
            )}
          </div>
          <p id={`${id}-print-hint`} className="text-sm text-muted-foreground">
            {printHint ??
              `${copyCount === 1 ? '1 placa' : `${copyCount} placas`} em ${describeSheetCount(list.signs)}, abertas em PDF numa nova aba.`}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_min(40vw,36rem)]">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
            <div className="min-w-0 flex-1">
              <SignScanField
                id={`${id}-scan`}
                inputRef={scanInput}
                noEanImages={noEanImages}
                disabled={saving}
                onAdd={addSign}
              />
            </div>
            {templates.length > 1 && (
              <Select
                items={templates.map(({ id: value, name }) => ({
                  value,
                  label: name
                }))}
                value={template?.id ?? null}
                onValueChange={(templateId) => {
                  if (templateId) {
                    setList((current) => ({ ...current, templateId }))
                  }
                }}
              >
                <div className="flex flex-col gap-2">
                  <SelectPrimitive.Label className="w-fit text-sm font-medium">
                    Modelo
                  </SelectPrimitive.Label>
                  <SelectTrigger className="min-w-40">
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
            )}
          </div>

          <section
            aria-labelledby={`${id}-list`}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id={`${id}-list`} className="text-lg font-semibold">
                Lista de placas
              </h2>
              <AddFromOfferDialog
                initialLook={{
                  size: list.signs.at(-1)?.size ?? DEFAULT_SIGN.size,
                  banner: list.signs.at(-1)?.banner ?? DEFAULT_SIGN.banner
                }}
                disabled={saving}
                onAdd={addFromOffer}
              />
            </div>
            {list.signs.length === 0 ? (
              <p className="text-muted-foreground">
                Nenhuma placa ainda. Bipe um produto para começar.
              </p>
            ) : (
              <ul className="@container flex flex-col gap-4">
                {list.signs.map((sign, index) => (
                  <SignRow
                    key={sign.key}
                    id={`${id}-sign-${sign.key}`}
                    number={index + 1}
                    sign={sign}
                    priceSource={priceSources.get(sign.key)}
                    selected={sign.key === selected?.key}
                    noEanImages={noEanImages}
                    photoVersion={photoVersion}
                    onSelect={() => setSelectedKey(sign.key)}
                    onChange={(changes) => {
                      if (changes.priceInCents === undefined) {
                        updateSign(sign.key, changes)
                        return
                      }
                      setPriceSource(sign.key)
                      setProductPrice(sign.product.id, changes.priceInCents)
                    }}
                    onRemove={() => removeSign(sign)}
                    onProductSaved={replaceProduct}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside
          aria-label="Prévia da placa"
          className="flex flex-col gap-3 lg:sticky lg:top-6 lg:self-start"
        >
          <h2 className="text-lg font-semibold">Prévia</h2>
          {selected && previewSize && template ? (
            <>
              <p className="text-sm text-muted-foreground">
                {previewSize.name}
              </p>
              <div className="rounded-lg bg-muted p-4">
                <SignSheet
                  size={previewSize}
                  className={
                    previewSize.orientation === 'portrait'
                      ? 'mx-auto w-2/3 shadow-sm'
                      : 'w-full shadow-sm'
                  }
                  signs={Array.from(
                    {
                      length: Math.min(
                        selected.copies,
                        getSignsPerSheet(previewSize)
                      )
                    },
                    () => ({
                      text: getSignText(selected.product),
                      priceInCents: selected.priceInCents,
                      style: selected.style,
                      banner: selected.banner,
                      colors: template.colors
                    })
                  )}
                />
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              A placa escolhida na lista aparece aqui.
            </p>
          )}
        </aside>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}
