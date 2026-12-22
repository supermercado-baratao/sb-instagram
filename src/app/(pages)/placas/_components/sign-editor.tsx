'use client'

import { Printer, Ruler, Save, UserRound } from 'lucide-react'
import { useId, useRef, useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { SignFontFaces } from '@/app/components/blocks/sign/font-faces'
import { showStoreSystemFailure } from '@/app/components/blocks/store-system/store-system-toast'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import {
  PROFILE_SETTINGS_PATH,
  SIGN_SETTINGS_PATH
} from '@/app/helpers/navigation'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import { useUserProfiles } from '@/app/hooks/use-user-profiles'
import type { StoreFont } from '@/models/font/font'
import { formatPrice, type OfferItem } from '@/models/offer/offer'
import { getPageTemplate, type PosterTemplate } from '@/models/poster/poster'
import { getProductName, type Product } from '@/models/product/product'
import type { SaveVersion } from '@/models/save-version/save-version'
import { listSignProfileOptions, toSignProfile } from '@/models/sign/profile'
import type { SignSettings } from '@/models/sign/settings'
import { getSignSheets } from '@/models/sign/sheets'
import { getSignKind, getSignKindChanges } from '@/models/sign/sign'
import {
  applySignChanges,
  createOfferSigns,
  createSigns,
  describeSignCount,
  findSignWithoutPrice,
  getInitialLook,
  groupSignsBySize,
  isSameSignList,
  type OfferSignLook,
  SIGN_LIST_MAX_LENGTH,
  type SignChanges,
  type SignItem,
  type SignList,
  type SignPriceSource,
  toStoredSignList
} from '@/models/sign/sign-list'
import { getSignSize, type SignSize } from '@/models/sign/size'

import { findSignPriceAction, saveSignListAction } from './actions'
import { AddFromOfferDialog } from './add-from-offer-dialog'
import { SignBatchBar } from './sign-batch-bar'
import { SignGroup } from './sign-group'
import { SignSizesField, SignTemplateSelect } from './sign-look-fields'
import { SignScanField } from './sign-scan-field'
import { kindOptions, SignSelect } from './sign-select'
import { SignSheetPreview } from './sign-sheet-preview'
import {
  getSignCheckboxSelector,
  getSignPriceId,
  SignTableRow
} from './sign-table-row'

export const SIGNS_PDF_PATH = '/placas/placas.pdf'

// A client-only key follows each sign, so a removed one never hands its fields' state to the next
type EditorSign = SignItem & { key: number }

type EditorList = Omit<SignList, 'signs'> & { signs: EditorSign[] }

const toSignList = ({ signs, ...list }: EditorList): SignList => ({
  ...list,
  signs: signs.map(
    ({
      product,
      priceInCents,
      style,
      banner,
      size,
      templateId,
      copies,
      profile
    }) => ({
      product,
      priceInCents,
      style,
      banner,
      size,
      templateId,
      copies,
      profile
    })
  )
})

const withKeys = (list: SignList): EditorList => ({
  ...list,
  signs: list.signs.map((sign, index) => ({ ...sign, key: index }))
})

const describeSignChanges = (
  count: number,
  changes: SignChanges,
  sizes: SignSize[]
) => {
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
    const size = getSignSize(sizes, changes.size).name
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
    ? `${signs} 1 já estava na lista.`
    : `${signs} ${skipped} já estavam na lista.`
}

type SignEditorProps = {
  templates: PosterTemplate[]
  // The store's sizes and colors, from Configurações → Placas (#192)
  settings: SignSettings
  initialList: SignList
  // What the editor opened, sent with each save so it never undoes another one (#169)
  version: SaveVersion
  noEanImages: string[]
  fonts: StoreFont[]
}

export const SignEditor = ({
  templates,
  settings,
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
  // The screen's own, starting from the last sign saved
  const [look, setLook] = useState(() =>
    getInitialLook(
      initialList.signs.at(-1),
      templates[0]?.id ?? '',
      settings.sizes
    )
  )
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

  const selected =
    list.signs.find(({ key }) => key === previewKey) ?? list.signs[0]
  const groups = groupSignsBySize(list.signs, settings.sizes)
  const sheets = getSignSheets(list.signs, settings.sizes, list)
  const checkedSigns = list.signs.filter(({ key }) => checkedKeys.has(key))
  const copyCount = list.signs.reduce((total, { copies }) => total + copies, 0)
  const missingPriceIndex = findSignWithoutPrice(list.signs)
  const printHint = (() => {
    if (list.signs.length === 0) return 'Adicione placas para imprimir.'
    if (missingPriceIndex !== -1) return 'Falta o preço de alguma placa.'
    return `${copyCount === 1 ? '1 placa' : `${copyCount} placas`} em ${sheets.length === 1 ? '1 folha' : `${sheets.length} folhas`}, em PDF numa nova aba.`
  })()

  const canOpenPdf = !dirty && list.signs.length > 0 && missingPriceIndex === -1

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
    setStatus(describeSignChanges(keys.length, changes, settings.sizes))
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
      `Preço de ${getProductName(product)} preenchido: R$ ${formatPrice(priceInCents)}.`
    )
  }

  // The server refuses a longer list, which would leave the store unable to save what it scanned
  const hasRoomFor = (count: number) => {
    if (list.signs.length + count <= SIGN_LIST_MAX_LENGTH) return true
    toast.error(
      `A lista aceita até ${SIGN_LIST_MAX_LENGTH} placas. Remova as que não usa mais.`,
      { duration: Infinity }
    )
    return false
  }

  const addSign = (product: Product) => {
    if (!hasRoomFor(look.sizes.length)) return
    const priced = list.signs.find(
      (sign) => sign.product.id === product.id && sign.priceInCents > 0
    )
    const added = createSigns(product, look, currentProfile).map((sign) => {
      const key = nextKey.current
      nextKey.current += 1
      return { ...sign, priceInCents: priced?.priceInCents ?? 0, key }
    })
    const [{ key }] = added
    setList((current) => ({ ...current, signs: [...current.signs, ...added] }))
    setPreviewKey(key)
    setStatus(
      added.length === 1
        ? `Placa de ${getProductName(product)} adicionada.`
        : `${added.length} placas de ${getProductName(product)} adicionadas.`
    )
    if (!priced) void fillPrice(key, product)
  }

  const duplicateSign = (sign: EditorSign, size: string) => {
    if (!hasRoomFor(1)) return
    const key = nextKey.current
    nextKey.current += 1
    setList((current) => ({
      ...current,
      signs: [...current.signs, { ...sign, size, copies: 1, key }]
    }))
    setPreviewKey(key)
    toast.success(
      `Placa de ${getProductName(sign.product)} duplicada em ${getSignSize(settings.sizes, size).name}.`
    )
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
      toast.info('As placas da oferta já estão na lista nesses tamanhos.')
      return
    }
    if (!hasRoomFor(signs.length)) return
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
    setStatus(`Placa de ${getProductName(sign.product)} removida.`)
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

  // Answers whether the list was saved
  const saveList = async () => {
    const requested = toSignList(list)
    const result = await saveSignListAction(
      toStoredSignList(requested),
      version
    )
    if (result.status === 'conflict') {
      showConflict(result.savedAt)
      return false
    }
    if (result.status === 'error') {
      // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
      toast.error(result.message, { duration: Infinity })
      return false
    }
    setSavedList(requested)
    setVersion(result.version)
    toast.success('Placas salvas.')
    return true
  }

  const save = () => {
    startSave(async () => {
      await saveList()
    })
  }

  const focusMissingPrice = () => {
    const field = document.querySelector<HTMLElement>(
      `#${CSS.escape(getSignPriceId(id, list.signs[missingPriceIndex].key))}`
    )
    field?.focus()
    field?.scrollIntoView({ block: 'center' })
    setStatus('Digite o preço desta placa para imprimir.')
  }

  const saveAndPrint = () => {
    // Opened by the click itself, since a browser blocks a tab opened after the save answers
    const tab = window.open('', '_blank')
    startSave(async () => {
      let saved = false
      try {
        saved = await saveList()
      } finally {
        if (!saved) tab?.close()
      }
      if (!saved) return
      if (tab) tab.location.href = SIGNS_PDF_PATH
      else {
        toast.warning(
          'O navegador bloqueou a nova aba. As placas estão salvas: clique em Imprimir placas.',
          { duration: Infinity }
        )
      }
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
                : 'Escolher perfil'}
              <span className="sr-only"> (mudar em Configurações)</span>
            </GuardedLink>
            <GuardedLink
              href={SIGN_SETTINGS_PATH}
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <Ruler data-icon="inline-start" aria-hidden />
              Tamanhos e cores
              <span className="sr-only"> (em Configurações)</span>
            </GuardedLink>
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
            {canOpenPdf ? (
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
            ) : (
              <Button
                variant="outline"
                disabled={saving || list.signs.length === 0}
                focusableWhenDisabled
                aria-describedby={`${id}-print-hint`}
                onClick={
                  missingPriceIndex === -1 ? saveAndPrint : focusMissingPrice
                }
              >
                <Printer data-icon="inline-start" aria-hidden />
                {dirty ? 'Salvar e imprimir' : 'Imprimir placas'}
              </Button>
            )}
          </div>
          <p id={`${id}-print-hint`} className="text-sm text-muted-foreground">
            {printHint}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_min(34vw,36rem)]">
        <div className="flex min-w-0 flex-col gap-8">
          <section
            aria-labelledby={`${id}-look`}
            className="flex flex-col gap-4 rounded-lg border border-border p-4"
          >
            <h2 id={`${id}-look`} className="font-semibold">
              Próximas placas
            </h2>
            <SignSizesField
              sizes={settings.sizes}
              value={look.sizes}
              disabled={saving}
              onChange={(sizes) =>
                setLook((current) => ({ ...current, sizes }))
              }
            />
            <div className="flex flex-wrap gap-4">
              <SignSelect
                label="Estilo"
                value={getSignKind(look)}
                options={kindOptions}
                disabled={saving}
                onChange={(kind) =>
                  setLook((current) => ({
                    ...current,
                    ...getSignKindChanges(kind)
                  }))
                }
                className="w-36"
              />
              <SignTemplateSelect
                templates={templates}
                value={
                  templates.some((item) => item.id === look.templateId)
                    ? look.templateId
                    : (templates[0]?.id ?? null)
                }
                disabled={saving}
                onChange={(templateId) =>
                  setLook((current) => ({ ...current, templateId }))
                }
                className="w-44"
              />
            </div>
            <SignScanField
              id={`${id}-scan`}
              inputRef={scanInput}
              noEanImages={noEanImages}
              disabled={saving}
              onAdd={addSign}
            />
          </section>

          <section
            aria-labelledby={`${id}-list`}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id={`${id}-list`} className="text-lg font-semibold">
                Lista de placas
              </h2>
              <AddFromOfferDialog
                sizes={settings.sizes}
                templates={templates}
                initialLook={look}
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
                      sizes={settings.sizes}
                      signs={group.signs}
                      templates={templates}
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
                          sizes={settings.sizes}
                          templateName={
                            templates.length > 1
                              ? getPageTemplate(templates, sign.templateId)
                                  ?.name
                              : undefined
                          }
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
                            if (changes.size !== undefined) {
                              changeSigns(
                                [sign.key],
                                { size: changes.size },
                                { followMoved: true }
                              )
                              return
                            }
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
                          onDuplicate={(size) => duplicateSign(sign, size)}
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
                    sizes={settings.sizes}
                    templates={templates}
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
          <SignSheetPreview
            id={id}
            sheets={sheets}
            selectedKey={selected?.key}
            selection={previewSelection}
            templates={templates}
            settings={settings}
            fonts={fonts}
            combineSizes={list.combineSizes}
            disabled={saving}
            onCombineSizesChange={(combineSizes) =>
              setList((current) => ({ ...current, combineSizes }))
            }
          />
        </aside>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  )
}
