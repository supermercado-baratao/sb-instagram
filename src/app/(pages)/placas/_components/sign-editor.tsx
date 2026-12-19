'use client'

import { Printer, Save, UserRound } from 'lucide-react'
import { useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { SignFontFaces } from '@/app/components/blocks/sign/font-faces'
import { showStoreSystemFailure } from '@/app/components/blocks/store-system/store-system-toast'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import { PROFILE_SETTINGS_PATH } from '@/app/helpers/navigation'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import { useUserProfiles } from '@/app/hooks/use-user-profiles'
import type { StoreFont } from '@/models/font/font'
import { formatPrice, type OfferItem } from '@/models/offer/offer'
import { getPageTemplate, type PosterTemplate } from '@/models/poster/poster'
import type { Product } from '@/models/product/product'
import type { SaveVersion } from '@/models/save-version/save-version'
import { listSignProfileOptions, toSignProfile } from '@/models/sign/profile'
import { getSignSheets } from '@/models/sign/sheets'
import { getSignSize } from '@/models/sign/sign'
import {
  applySignChanges,
  createOfferSigns,
  createSign,
  DEFAULT_SIGN,
  describeSignCount,
  findSignWithoutPrice,
  groupSignsBySize,
  isSameSignList,
  type OfferSignLook,
  type SignChanges,
  type SignItem,
  type SignList,
  type SignPriceSource,
  toStoredSignList
} from '@/models/sign/sign-list'

import { findSignPriceAction, saveSignListAction } from './actions'
import { AddFromOfferDialog } from './add-from-offer-dialog'
import { SignBatchBar } from './sign-batch-bar'
import { SignGroup } from './sign-group'
import { SignScanField } from './sign-scan-field'
import { SignSheetPreview } from './sign-sheet-preview'
import { getSignCheckboxSelector, SignTableRow } from './sign-table-row'
import { TemplateMenu } from './template-menu'

export const SIGNS_PDF_PATH = '/placas/placas.pdf'

// A client-only key follows each sign, so a removed one never hands its fields' state to the next
type EditorSign = SignItem & { key: number }

type EditorList = Omit<SignList, 'signs'> & { signs: EditorSign[] }

const toSignList = ({ signs, ...list }: EditorList): SignList => ({
  ...list,
  signs: signs.map(
    ({ product, priceInCents, style, banner, size, copies, profile }) => ({
      product,
      priceInCents,
      style,
      banner,
      size,
      copies,
      profile
    })
  )
})

const withKeys = (list: SignList): EditorList => ({
  ...list,
  signs: list.signs.map((sign, index) => ({ ...sign, key: index }))
})

const describeSignChanges = (count: number, changes: SignChanges) => {
  const signs = describeSignCount(count)
  if (changes.profile !== undefined) {
    const profile = changes.profile
      ? `o perfil ${changes.profile.name}`
      : 'as fontes padrão'
    return count === 1
      ? `1 placa passou para ${profile}.`
      : `${signs} passaram para ${profile}.`
  }
  if (changes.size !== undefined) {
    const size = getSignSize(changes.size).name
    return count === 1
      ? `1 placa passou para ${size}.`
      : `${signs} passaram para ${size}.`
  }
  return count === 1 ? '1 placa alterada.' : `${signs} alteradas.`
}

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
  fonts: StoreFont[]
}

export const SignEditor = ({
  templates,
  initialList,
  version: initialVersion,
  noEanImages,
  fonts
}: SignEditorProps) => {
  const id = useId()
  const profiles = useUserProfiles()
  const currentProfile = profiles.current
    ? toSignProfile(profiles.current)
    : null
  const [list, setList] = useState(() => withKeys(initialList))
  const [savedList, setSavedList] = useState(initialList)
  const [version, setVersion] = useState(initialVersion)
  const { reloading, showConflict, conflictDialog } =
    useSaveConflict('das placas')
  const [previewKey, setPreviewKey] = useState<number>()
  const [previewSelection, setPreviewSelection] = useState(0)
  // The screen's own, never saved (#170)
  const [checkedKeys, setCheckedKeys] = useState(new Set<number>())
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
    list.signs.find(({ key }) => key === previewKey) ?? list.signs[0]
  const groups = groupSignsBySize(list.signs)
  const sheets = getSignSheets(list.signs, list)
  const checkedSigns = list.signs.filter(({ key }) => checkedKeys.has(key))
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

  const setChecked = (keys: number[], checked: boolean) =>
    setCheckedKeys((current) => {
      const next = new Set(current)
      for (const key of keys) {
        if (checked) next.add(key)
        else next.delete(key)
      }
      return next
    })

  const focusSign = (key: number | undefined) => {
    if (key === undefined) return
    const checkbox = document.querySelector<HTMLElement>(
      getSignCheckboxSelector(id, key)
    )
    checkbox?.focus()
    checkbox?.scrollIntoView({ block: 'nearest' })
  }

  // A sign that changes size moves to its new group, so the focus follows it there, unless the
  // control used stays on screen (the selection bar)
  const changeSigns = (
    keys: number[],
    changes: SignChanges,
    { followMoved }: { followMoved: boolean }
  ) => {
    const targets = new Set(keys)
    flushSync(() => {
      setList((current) => ({
        ...current,
        signs: applySignChanges(
          current.signs,
          ({ key }) => targets.has(key),
          changes
        )
      }))
    })
    if (changes.size !== undefined) {
      setPreviewKey(keys[0])
      if (followMoved) focusSign(keys[0])
    }
    setStatus(describeSignChanges(keys.length, changes))
  }

  const removeChecked = () => {
    const count = checkedSigns.length
    // The selection bar goes away with the dialog's button, so the focus moves to the code field
    flushSync(() => {
      setList((current) => ({
        ...current,
        signs: current.signs.filter(({ key }) => !checkedKeys.has(key))
      }))
      setCheckedKeys(new Set())
    })
    setPriceSources((current) => {
      const next = new Map(current)
      for (const key of checkedKeys) next.delete(key)
      return next
    })
    setStatus(
      count === 1
        ? '1 placa removida.'
        : `${describeSignCount(count)} removidas.`
    )
    scanInput.current?.focus()
  }

  const clearChecked = () => {
    const [first] = checkedSigns
    // The selection bar goes away with the button that had focus
    flushSync(() => setCheckedKeys(new Set()))
    focusSign(first?.key)
  }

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
      ...createSign(product, list.signs.at(-1), currentProfile),
      priceInCents: priced?.priceInCents ?? 0,
      key
    }
    setList((current) => ({ ...current, signs: [...current.signs, sign] }))
    setPreviewKey(key)
    setStatus(`Placa de ${product.description} adicionada.`)
    if (!priced) void fillPrice(key, product)
  }

  const addFromOffer = (items: OfferItem[], look: OfferSignLook) => {
    toast.dismiss()
    if (items.length === 0) {
      toast.info('A oferta salva não tem produtos nas artes.')
      return
    }
    const { signs, skipped } = createOfferSigns(
      items,
      list.signs,
      look,
      currentProfile
    )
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
    setPreviewKey(added[0]?.key)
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
    setChecked([sign.key], false)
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

  return (
    <div className="flex flex-col gap-8">
      {conflictDialog}
      <SignFontFaces fonts={fonts} />
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">Placas</h1>
          <p className="text-muted-foreground">
            Placas de preço para imprimir em folhas A4.
          </p>
          <div className="-ml-2.5 flex flex-wrap gap-1">
            <GuardedLink
              href={PROFILE_SETTINGS_PATH}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <UserRound data-icon="inline-start" aria-hidden />
              {profiles.current
                ? `Perfil: ${profiles.current.name}`
                : 'Sem perfil'}
              <span className="sr-only"> (mudar em Configurações)</span>
            </GuardedLink>
            {templates.length > 1 && template && (
              <TemplateMenu
                templates={templates}
                template={template}
                disabled={saving}
                onChange={(templateId) =>
                  setList((current) => ({ ...current, templateId }))
                }
              />
            )}
          </div>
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
              `${copyCount === 1 ? '1 placa' : `${copyCount} placas`} em ${sheets.length === 1 ? '1 folha' : `${sheets.length} folhas`}, abertas em PDF numa nova aba.`}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_min(40vw,36rem)]">
        <div className="flex min-w-0 flex-col gap-8">
          <SignScanField
            id={`${id}-scan`}
            inputRef={scanInput}
            noEanImages={noEanImages}
            disabled={saving}
            onAdd={addSign}
          />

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
              <>
                {groups.map((group) => {
                  const keys = group.signs.map(({ key }) => key)
                  return (
                    <SignGroup
                      key={group.size}
                      id={`${id}-group-${group.size}`}
                      size={group.size}
                      signs={group.signs}
                      checkedCount={
                        keys.filter((key) => checkedKeys.has(key)).length
                      }
                      disabled={saving}
                      onCheckAll={(checked) => setChecked(keys, checked)}
                      onChange={(changes) =>
                        changeSigns(keys, changes, { followMoved: true })
                      }
                    >
                      {group.signs.map((sign) => (
                        <SignTableRow
                          key={sign.key}
                          id={id}
                          signKey={sign.key}
                          sign={sign}
                          priceSource={priceSources.get(sign.key)}
                          checked={checkedKeys.has(sign.key)}
                          previewed={sign.key === selected?.key}
                          noEanImages={noEanImages}
                          photoVersion={photoVersion}
                          onCheckedChange={(checked) =>
                            setChecked([sign.key], checked)
                          }
                          onPreview={() => {
                            setPreviewKey(sign.key)
                            setPreviewSelection((current) => current + 1)
                          }}
                          onChange={(changes) => {
                            if (changes.priceInCents === undefined) {
                              updateSign(sign.key, changes)
                              return
                            }
                            setPriceSource(sign.key)
                            setProductPrice(
                              sign.product.id,
                              changes.priceInCents
                            )
                          }}
                          onRemove={() => removeSign(sign)}
                          onProductSaved={replaceProduct}
                        />
                      ))}
                    </SignGroup>
                  )
                })}
                {checkedSigns.length > 0 && (
                  <SignBatchBar
                    signs={checkedSigns}
                    profileOptions={listSignProfileOptions(
                      profiles.profiles,
                      list.signs,
                      fonts
                    )}
                    selectionId={checkedSigns.map(({ key }) => key).join(',')}
                    onChange={(changes) =>
                      changeSigns(
                        checkedSigns.map(({ key }) => key),
                        changes,
                        { followMoved: false }
                      )
                    }
                    onRemove={removeChecked}
                    onClear={clearChecked}
                  />
                )}
              </>
            )}
          </section>
        </div>

        <aside
          aria-labelledby={`${id}-preview`}
          className="flex flex-col gap-3 lg:sticky lg:top-6 lg:self-start"
        >
          <h2 id={`${id}-preview`} className="text-lg font-semibold">
            Prévia
          </h2>
          {template && (
            <SignSheetPreview
              id={id}
              sheets={sheets}
              selectedKey={selected?.key}
              selection={previewSelection}
              colors={template.colors}
              fonts={fonts}
              combineSizes={list.combineSizes}
              disabled={saving}
              onCombineSizesChange={(combineSizes) =>
                setList((current) => ({ ...current, combineSizes }))
              }
            />
          )}
        </aside>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}
