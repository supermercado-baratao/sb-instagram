'use client'

import { Select as SelectPrimitive } from '@base-ui/react/select'
import { cn } from 'cn'
import {
  CircleAlert,
  Images,
  ListChecks,
  Plus,
  RefreshCw,
  Save,
  TriangleAlert
} from 'lucide-react'
import { useState, useTransition } from 'react'
import { flushSync } from 'react-dom'
import { toast } from 'sonner'

import { PosterFormatToggle } from '@/app/components/blocks/poster/poster-format-toggle'
import {
  showStoreSystemFailure,
  showStoreSystemSetup
} from '@/app/components/blocks/store-system/store-system-toast'
import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { Button, buttonVariants } from '@/app/components/ui/shadcn/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel
} from '@/app/components/ui/shadcn/field'
import { Input } from '@/app/components/ui/shadcn/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/app/components/ui/shadcn/select'
import { Spinner } from '@/app/components/ui/shadcn/spinner'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/app/components/ui/shadcn/tabs'
import { GENERATIONS_PATH } from '@/app/helpers/generation'
import { useSaveConflict } from '@/app/hooks/use-save-conflict'
import { useToday } from '@/app/hooks/use-today'
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning'
import {
  addPage,
  applyProductPrices,
  clearOfferPrices,
  clearOfferProducts,
  copySlotToNewPage,
  copySlotToPage,
  countProducts,
  findPageWithoutPrice,
  formatValidUntil,
  getOfferCheckItems,
  getPageConflict,
  isValidityExpired,
  listOfferProductIds,
  movePage,
  moveSlotToNewPage,
  moveSlotToPage,
  type OfferBackupSummary,
  type OfferContent,
  type OfferPage,
  removePage,
  replaceProduct,
  setMissingProductPrice,
  setProductPrice,
  setSlot
} from '@/models/offer/offer'
import {
  type Brand,
  DEFAULT_POSTER_FORMAT,
  isOfferTheme,
  offerThemes,
  type PosterFormat,
  type PosterTemplate
} from '@/models/poster/poster'
import { getProductName, type Product } from '@/models/product/product'
import type { SaveVersion } from '@/models/save-version/save-version'
import {
  describeOfferCheck,
  describePriceRefresh,
  type StoreSystemStatus
} from '@/models/store-system/store-system'

import {
  checkOfferAction,
  generateOfferAction,
  refreshStorePricesAction,
  restoreOfferAction,
  saveOfferAction
} from './actions'
import { ExpiredOfferDialog } from './expired-offer-dialog'
import type { MoveTarget } from './move-product-button'
import { OfferActionsMenu } from './offer-actions-menu'
import { type OfferCheckState, OfferCheckSummary } from './offer-check-summary'
import { PagePanel } from './page-panel'
import { PosterFullView } from './poster-full-view'
import { PosterStage } from './poster-stage'
import { PRICE_MISSING_ATTRIBUTE } from './price-field'

type OfferEditorProps = {
  offer: OfferContent
  // What the editor opened, sent with each save so it never undoes another one (#169)
  version: SaveVersion
  backup: OfferBackupSummary | undefined
  brand: Brand
  templates: PosterTemplate[]
  noEanImages: string[]
  // Prices come from the store's management system (#154)
  storeSystem: StoreSystemStatus
}

type Status = {
  kind: 'error' | 'info'
  message: string
  // A new id remounts the message, so the same text twice in a row is announced again
  id: number
}

const viewGenerations = (
  <GuardedLink
    href={GENERATIONS_PATH}
    className={buttonVariants({ variant: 'outline', size: 'sm' })}
    onLeave={() => toast.dismiss()}
  >
    Ver ofertas geradas
  </GuardedLink>
)

const generationActions = (
  <div className="ml-auto shrink-0">{viewGenerations}</div>
)

const getTabId = (key: number) => `page-tab-${key}`

const describeLeftOut = (count: number) =>
  count === 1
    ? '1 produto excluído do cadastro desde essa versão ficou de fora.'
    : `${count} produtos excluídos do cadastro desde essa versão ficaram de fora.`

// A toast, since a slot can be too far down the page to see the header's status line
const notify = (message: string, warnedPage?: number) => {
  toast.dismiss()
  if (warnedPage === undefined) {
    toast.info(message)
    return
  }
  toast.warning(
    `${message} A arte ${warnedPage + 1} já tem outro produto com um código em comum.`,
    { duration: 10_000 }
  )
}

const UNDO_NOTE = 'Para desfazer, volte à versão anterior de novo.'

export const OfferEditor = ({
  offer,
  version: initialVersion,
  backup: initialBackup,
  brand,
  templates,
  noEanImages,
  storeSystem
}: OfferEditorProps) => {
  const [content, setContent] = useState(offer)
  const [saved, setSaved] = useState(offer)
  const [version, setVersion] = useState(initialVersion)
  const { reloading, showConflict, conflictDialog } =
    useSaveConflict('da oferta')
  // Pages have no id until they are saved, so each one gets a key that follows it when it moves
  const [pageKeys, setPageKeys] = useState(() =>
    offer.pages.map((_, index) => index)
  )
  const [selectedKey, setSelectedKey] = useState(0)
  // Only for the preview: every generation renders both formats
  const [previewFormat, setPreviewFormat] = useState<PosterFormat>(
    DEFAULT_POSTER_FORMAT
  )
  const [status, setStatus] = useState<Status>()
  // A photo keeps its URL when it changes, so an edited product needs a new one to reload it
  const [photoVersion, setPhotoVersion] = useState<number>()
  // The price fields keep what was typed, so clearing the offer remounts them with the new content
  const [clearCount, setClearCount] = useState(0)
  const [confirmingExpired, setConfirmingExpired] = useState(false)
  const [saving, startSave] = useTransition()
  const [generating, startGenerate] = useTransition()
  const [backup, setBackup] = useState(initialBackup)
  const [restoring, startRestore] = useTransition()
  const [refreshing, startRefresh] = useTransition()
  // Only informs: never saved, and it blocks nothing (#155)
  const [check, setCheck] = useState<OfferCheckState>()
  const [checkNotice, setCheckNotice] = useState('')
  const [checking, startCheck] = useTransition()
  const busy = saving || generating || restoring || refreshing || checking
  const dirty = content !== saved
  const today = useToday()
  const expired = today !== null && isValidityExpired(content.validUntil, today)

  const selectedIndex = Math.max(pageKeys.indexOf(selectedKey), 0)
  const selectedPage = content.pages[selectedIndex]
  const productCount = countProducts(content.pages)
  const checkItems = getOfferCheckItems(content.pages)

  // Before the system is set up, the buttons say what is missing instead (#182)
  const lacksProducts = storeSystem === 'on' && productCount === 0
  const lacksCheckItems = storeSystem === 'on' && checkItems.length === 0

  useUnsavedChangesWarning(dirty && !reloading)

  const update = (changes: Partial<OfferContent>) => {
    setContent((current) => ({ ...current, ...changes }))
    setStatus(undefined)
  }

  const show = (status: Omit<Status, 'id'>) =>
    setStatus({ ...status, id: Date.now() })

  const updatePage = (index: number, page: OfferPage) =>
    update({ pages: content.pages.with(index, page) })

  const updatePrice = (productId: string, priceInCents: number) =>
    update({ pages: setProductPrice(content.pages, productId, priceInCents) })

  // Arrives after the product went in, so it reads the content of that moment
  const fillStorePrice = (productId: string, priceInCents: number) =>
    setContent((current) => ({
      ...current,
      pages: setMissingProductPrice(current.pages, productId, priceInCents)
    }))

  // The forms are inert meanwhile, so only a price from a scan made before can come in
  const refreshPrices = () => {
    if (storeSystem === 'setup') {
      showStoreSystemSetup()
      return
    }
    startRefresh(async () => {
      const result = await refreshStorePricesAction(
        listOfferProductIds(content.pages)
      )
      toast.dismiss()
      if (result.status === 'error') {
        showStoreSystemFailure(result.message, 'error')
        return
      }
      const { prices, missing, failed } = result
      const { changed } = applyProductPrices(content.pages, prices)
      setContent((current) => ({
        ...current,
        pages: applyProductPrices(current.pages, prices).pages
      }))
      setStatus(undefined)
      const summary = describePriceRefresh({
        found: Object.keys(prices).length,
        changed,
        missing,
        failed
      })
      // "Gerar oferta" uses the saved offer, so the new prices only count once saved
      const message =
        changed > 0
          ? `${summary} Salve a oferta para usar os novos preços.`
          : summary
      if (failed > 0) toast.warning(message, { duration: Infinity })
      else toast.success(message, { duration: 10_000 })
    })
  }

  // Checks what is on screen, unsaved changes included, like "Atualizar preços"
  const checkOffer = () => {
    if (storeSystem === 'setup') {
      showStoreSystemSetup()
      return
    }
    // Cleared outside the transition, so the same outcome twice is announced again
    flushSync(() => setCheckNotice(''))
    startCheck(async () => {
      const result = await checkOfferAction(
        checkItems.map(({ product, priceInCents }) => ({
          productId: product.id,
          priceInCents
        }))
      )
      if (result.status === 'error') {
        setCheck({ kind: 'error', message: result.message })
        setCheckNotice(`Não foi possível conferir a oferta. ${result.message}`)
        return
      }
      if (result.items.length === 0) {
        setCheck(undefined)
        setCheckNotice('Nenhum produto para conferir.')
        return
      }
      setCheck({
        kind: 'checked',
        checks: Object.fromEntries(
          result.items.map((item) => [item.productId, item])
        )
      })
      setCheckNotice(`Oferta conferida: ${describeOfferCheck(result.items)}`)
    })
  }

  const closeCheck = () => {
    // The close button goes away with the summary
    flushSync(() => {
      setCheck(undefined)
      setCheckNotice('')
    })
    document.querySelector<HTMLElement>('#check-offer')?.focus()
  }

  // The product is already saved, so the saved copy takes it too and the offer doesn't look changed
  const updateProduct = (product: Product) => {
    const next = { ...content, pages: replaceProduct(content.pages, product) }
    setContent(next)
    setSaved(
      saved === content
        ? next
        : { ...saved, pages: replaceProduct(saved.pages, product) }
    )
    setPhotoVersion(Date.now())
    toast.success(`${getProductName(product)} atualizado.`)
  }

  const addNewPage = () => {
    const key = Math.max(...pageKeys) + 1
    update({ pages: addPage(content.pages, templates[0]?.id ?? '') })
    setPageKeys([...pageKeys, key])
    setSelectedKey(key)
  }

  const moveSelectedPage = (to: number) => {
    update({ pages: movePage(content.pages, selectedIndex, to) })
    setPageKeys(movePage(pageKeys, selectedIndex, to))
    // The focused button stays put while the tab labels renumber
    show({ kind: 'info', message: `Arte movida para a posição ${to + 1}.` })
  }

  const copyProduct = (position: number, target: MoveTarget) => {
    const from = { page: selectedIndex, position }
    const copied = selectedPage.slots[position]
    if (!copied) return
    const description = getProductName(copied.product)

    if (target.kind === 'new-page') {
      update({
        pages: copySlotToNewPage(content.pages, from, templates[0]?.id ?? '')
      })
      setPageKeys([...pageKeys, Math.max(...pageKeys) + 1])
      notify(
        `${description} copiado para a nova arte ${content.pages.length + 1}.`
      )
      return
    }

    const { to } = target
    update({ pages: copySlotToPage(content.pages, from, to) })
    const warnsTarget =
      getPageConflict(content.pages[to.page], copied.product) === 'shared-code'
    notify(
      `${description} copiado para a arte ${to.page + 1}.`,
      warnsTarget ? to.page : undefined
    )
  }

  const moveProduct = (position: number, target: MoveTarget) => {
    const from = { page: selectedIndex, position }
    const moved = selectedPage.slots[position]
    if (!moved) return
    const description = getProductName(moved.product)

    if (target.kind === 'new-page') {
      update({
        pages: moveSlotToNewPage(content.pages, from, templates[0]?.id ?? '')
      })
      setPageKeys([...pageKeys, Math.max(...pageKeys) + 1])
      notify(
        `${description} movido para a nova arte ${content.pages.length + 1}.`
      )
      return
    }

    const { to } = target
    const other = content.pages[to.page].slots[to.position]
    const pages = moveSlotToPage(content.pages, from, to)
    update({ pages })
    // Reads the pages after the move, when the product that left no longer counts as a conflict
    const withoutMoved = setSlot(pages[to.page], to.position, null)
    const warnsTarget =
      getPageConflict(withoutMoved, moved.product) === 'shared-code'
    if (!other) {
      notify(
        `${description} movido para a arte ${to.page + 1}.`,
        warnsTarget ? to.page : undefined
      )
      return
    }
    const withoutOther = setSlot(pages[from.page], position, null)
    const warnsSource =
      getPageConflict(withoutOther, other.product) === 'shared-code'
    const warnedPage = warnsSource ? from.page : to.page
    notify(
      `${description} movido para a arte ${to.page + 1}, e ${getProductName(other.product)} veio para esta arte.`,
      warnsTarget || warnsSource ? warnedPage : undefined
    )
  }

  const removeSelectedPage = () => {
    const keys = removePage(pageKeys, selectedIndex)
    const nextKey = keys[Math.min(selectedIndex, keys.length - 1)]
    // The panel goes away with the button that had focus, so it moves to the next page's tab
    flushSync(() => {
      update({ pages: removePage(content.pages, selectedIndex) })
      setPageKeys(keys)
      setSelectedKey(nextKey)
      show({ kind: 'info', message: `Arte ${selectedIndex + 1} removida.` })
    })
    document.querySelector<HTMLElement>(`#${getTabId(nextKey)}`)?.focus()
  }

  const clear = (next: OfferContent, message: string) => {
    setContent(next)
    setClearCount(clearCount + 1)
    show({ kind: 'info', message })
  }

  // Says which page lacks a price and takes the focus to it
  const showMissingPrice = () => {
    const pageWithoutPrice = findPageWithoutPrice(content.pages)
    if (pageWithoutPrice === -1) return false
    flushSync(() => {
      setSelectedKey(pageKeys[pageWithoutPrice])
      show({
        kind: 'error',
        message: `Falta o preço de algum produto da arte ${pageWithoutPrice + 1}.`
      })
    })
    document
      .querySelector<HTMLElement>(`[${CSS.escape(PRICE_MISSING_ATTRIBUTE)}]`)
      ?.focus()
    return true
  }

  // Answers whether the offer was saved
  const saveContent = async () => {
    const snapshot = content
    const result = await saveOfferAction(snapshot, version)
    setStatus(undefined)
    if (result.status === 'conflict') {
      showConflict(result.savedAt)
      return false
    }
    if (result.status === 'error') {
      // An error stays until it is closed, so it isn't missed (WCAG 2.2.1)
      toast.error(result.message, { duration: Infinity })
      return false
    }
    setSaved(snapshot)
    setVersion(result.version)
    setBackup(result.backup)
    return true
  }

  const save = () => {
    if (showMissingPrice()) return
    startSave(async () => {
      if (await saveContent()) toast.success('Oferta salva.')
    })
  }

  const restore = () => {
    startRestore(async () => {
      const result = await restoreOfferAction()
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      const { content: restored, missingProductCount } = result
      const keys = restored.pages.map((_, index) => index)
      setContent(restored)
      setSaved(restored)
      setVersion(result.version)
      setPageKeys(keys)
      setSelectedKey(keys[0])
      setClearCount(clearCount + 1)
      setStatus(undefined)
      setBackup(result.backup)
      if (missingProductCount > 0) {
        // Stays until closed, like an error, since the store has to place those products again
        toast.warning(
          `Versão anterior restaurada. ${describeLeftOut(missingProductCount)} ${UNDO_NOTE}`,
          { duration: Infinity }
        )
        return
      }
      toast.success(`Versão anterior restaurada. ${UNDO_NOTE}`, {
        duration: 10_000
      })
    })
  }

  const generate = () => {
    show({ kind: 'info', message: 'Gerando a oferta…' })
    startGenerate(async () => {
      // A generation copies the saved offer
      if (dirty) {
        if (!(await saveContent())) return
        show({ kind: 'info', message: 'Oferta salva. Gerando…' })
      }
      const result = await generateOfferAction()
      setStatus(undefined)
      toast.dismiss()
      if (result.status === 'error') {
        toast.error(result.message, { duration: Infinity })
        return
      }
      // Longer than the default, so there is time to reach its action
      toast.success(`Oferta ${result.number} gerada.`, {
        duration: 10_000,
        action: generationActions
      })
    })
  }

  const requestGenerate = () => {
    if (showMissingPrice()) return
    if (expired) setConfirmingExpired(true)
    else generate()
  }

  const generateLabel = dirty ? 'Salvar e gerar' : 'Gerar oferta'

  return (
    <div className="flex flex-col gap-8">
      {conflictDialog}
      <ExpiredOfferDialog
        validUntil={formatValidUntil(content.validUntil)}
        open={confirmingExpired}
        onOpenChange={setConfirmingExpired}
        getValidityField={() =>
          document.querySelector<HTMLElement>('#offer-valid-until')
        }
        onConfirm={generate}
      />
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight wrap-break-word">
              Oferta atual
            </h1>
            <p className="text-sm text-muted-foreground">
              {dirty ? 'Alterações não salvas' : 'Tudo salvo'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OfferActionsMenu
              pages={content.pages}
              selectedIndex={selectedIndex}
              backup={backup}
              dirty={dirty}
              busy={busy}
              restoring={restoring}
              onRestore={restore}
              onClearPrices={() =>
                clear(
                  clearOfferPrices(content),
                  'Preços e validade limpos. Digite os novos preços e salve.'
                )
              }
              onClearProducts={() =>
                clear(
                  clearOfferProducts(content),
                  'Produtos, preços e validade limpos. Coloque os novos produtos e salve.'
                )
              }
            />
            {storeSystem !== 'unused' && (
              <Button
                variant="outline"
                disabled={lacksProducts || busy}
                focusableWhenDisabled
                aria-describedby={
                  lacksProducts ? 'refresh-prices-hint' : undefined
                }
                onClick={refreshPrices}
              >
                {refreshing ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <RefreshCw data-icon="inline-start" aria-hidden />
                )}
                {refreshing ? 'Atualizando preços…' : 'Atualizar preços'}
              </Button>
            )}
            {storeSystem !== 'unused' && (
              <Button
                id="check-offer"
                variant="outline"
                disabled={lacksCheckItems || busy}
                focusableWhenDisabled
                aria-describedby={
                  lacksCheckItems ? 'check-offer-hint' : undefined
                }
                onClick={checkOffer}
              >
                {checking ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <ListChecks data-icon="inline-start" aria-hidden />
                )}
                {checking ? 'Conferindo oferta…' : 'Conferir oferta'}
              </Button>
            )}
            <Button
              variant="outline"
              disabled={busy}
              focusableWhenDisabled
              aria-describedby="generate-description"
              onClick={requestGenerate}
            >
              {generating ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Images data-icon="inline-start" aria-hidden />
              )}
              {generating ? 'Gerando oferta…' : generateLabel}
            </Button>
            <Button disabled={busy} focusableWhenDisabled onClick={save}>
              {saving ? (
                <Spinner data-icon="inline-start" aria-hidden />
              ) : (
                <Save data-icon="inline-start" aria-hidden />
              )}
              {saving ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </div>
        <p id="generate-description" className="text-sm text-muted-foreground">
          Gerar oferta cria as artes para o feed e para os Stories, o PDF para
          imprimir, o roteiro da locução e a lista de produtos, e guarda tudo em
          Ofertas, na aba Geradas.
        </p>
        {lacksProducts && (
          <p id="refresh-prices-hint" className="text-sm text-muted-foreground">
            Coloque produtos na oferta para atualizar os preços pelo sistema da
            loja.
          </p>
        )}
        {lacksCheckItems && (
          <p id="check-offer-hint" className="text-sm text-muted-foreground">
            Coloque produtos com preço nas artes para conferir a oferta no
            sistema da loja.
          </p>
        )}
        <p aria-live="polite" className="sr-only">
          {checkNotice}
        </p>
        <div aria-live="polite" className="min-h-5">
          {status && (
            <p
              key={status.id}
              className={cn(
                'flex items-center gap-2 text-sm',
                status.kind === 'error' && 'text-destructive',
                status.kind === 'info' && 'text-muted-foreground'
              )}
            >
              {status.kind === 'error' && (
                <CircleAlert className="size-4 shrink-0" aria-hidden />
              )}
              {status.message}
            </p>
          )}
        </div>
        {check && (
          <OfferCheckSummary
            state={check}
            pages={content.pages}
            onClose={closeCheck}
          />
        )}
      </header>

      {/* The preview column is as wide as a poster as tall as the screen, up to 40% of the width */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_min(40vw,calc((100dvh-6rem)*0.8))]">
        {/* What is typed while restoring would be replaced by the restored offer */}
        <div
          className="flex min-w-0 flex-col gap-10"
          inert={restoring || refreshing}
        >
          <section
            aria-labelledby="offer-texts-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 id="offer-texts-heading" className="text-lg font-semibold">
                Tema e textos da oferta
              </h2>
              <p className="text-sm text-muted-foreground">
                Valem para todas as artes.
              </p>
            </div>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Select
                items={offerThemes.map(({ id: value, name }) => ({
                  value,
                  label: name
                }))}
                value={content.theme}
                onValueChange={(theme) => {
                  if (isOfferTheme(theme)) update({ theme })
                }}
              >
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <SelectPrimitive.Label className="w-fit text-sm font-medium">
                    Tema
                  </SelectPrimitive.Label>
                  <SelectTrigger className="min-w-40 self-start">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {offerThemes.map(({ id: value, name }) => (
                      <SelectItem key={value} value={value}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </div>
              </Select>
              <Field>
                <FieldLabel htmlFor="offer-valid-until">Válida até</FieldLabel>
                <Input
                  id="offer-valid-until"
                  type="date"
                  value={content.validUntil ?? ''}
                  aria-describedby={
                    expired ? 'offer-valid-until-expired' : undefined
                  }
                  onChange={(event) =>
                    update({ validUntil: event.target.value || null })
                  }
                />
                {expired && (
                  <FieldDescription
                    id="offer-valid-until-expired"
                    className="flex items-center gap-2 text-amber-700 dark:text-amber-400"
                  >
                    <TriangleAlert className="size-4 shrink-0" aria-hidden />
                    Esta data já passou.
                  </FieldDescription>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="offer-highlight-title">
                  Título do destaque
                </FieldLabel>
                <Input
                  id="offer-highlight-title"
                  value={content.highlightTitle}
                  onChange={(event) =>
                    update({ highlightTitle: event.target.value })
                  }
                />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="offer-highlight-message">
                  Mensagem do destaque
                </FieldLabel>
                <Input
                  id="offer-highlight-message"
                  value={content.highlightMessage}
                  onChange={(event) =>
                    update({ highlightMessage: event.target.value })
                  }
                />
              </Field>
            </FieldGroup>
          </section>

          <section
            aria-labelledby="offer-pages-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="offer-pages-heading" className="text-lg font-semibold">
                  Artes
                </h2>
                <p className="text-sm text-muted-foreground">
                  Bipe ou digite o código e aperte Enter para colocar o produto.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={addNewPage}>
                  <Plus data-icon="inline-start" aria-hidden />
                  Adicionar arte
                </Button>
              </div>
            </div>
            <Tabs
              value={selectedKey}
              onValueChange={(key) => setSelectedKey(Number(key))}
              className="gap-6"
            >
              <TabsList
                aria-label="Artes da oferta"
                className="max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto"
              >
                {pageKeys.map((key, index) => (
                  <TabsTrigger key={key} id={getTabId(key)} value={key}>
                    Arte {index + 1}
                  </TabsTrigger>
                ))}
              </TabsList>
              {/* Only the selected panel is mounted, so moving its page never re-inserts the
                  focused button's DOM node, which would blur it */}
              <TabsContent
                key={`${selectedKey}-${clearCount}`}
                value={selectedKey}
                tabIndex={-1}
              >
                <PagePanel
                  index={selectedIndex}
                  pages={content.pages}
                  theme={content.theme}
                  templates={templates}
                  noEanImages={noEanImages}
                  photoVersion={photoVersion}
                  checks={check?.kind === 'checked' ? check.checks : undefined}
                  onChange={(page) => updatePage(selectedIndex, page)}
                  onPriceChange={updatePrice}
                  onStorePrice={
                    storeSystem === 'on' ? fillStorePrice : undefined
                  }
                  onProductSaved={updateProduct}
                  onNotice={(message) => show({ kind: 'info', message })}
                  onMove={moveSelectedPage}
                  onMoveProduct={moveProduct}
                  onCopyProduct={copyProduct}
                  onRemove={removeSelectedPage}
                />
              </TabsContent>
            </Tabs>
          </section>
        </div>

        <aside
          aria-labelledby="offer-preview-heading"
          className="flex flex-col items-center gap-3 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)] lg:self-start"
        >
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <h2 id="offer-preview-heading" className="text-lg font-semibold">
              Pré-visualização da arte {selectedIndex + 1}
            </h2>
            <PosterFullView
              content={content}
              brand={brand}
              templates={templates}
              photoVersion={photoVersion}
              selectedIndex={selectedIndex}
              format={previewFormat}
              onFormatChange={setPreviewFormat}
            />
          </div>
          <PosterFormatToggle
            aria-label="Formato da pré-visualização"
            value={previewFormat}
            onValueChange={setPreviewFormat}
          />
          <PosterStage
            content={content}
            brand={brand}
            templates={templates}
            photoVersion={photoVersion}
            index={selectedIndex}
            format={previewFormat}
            className={cn(
              'w-full lg:aspect-auto lg:max-w-none lg:flex-1 lg:items-start',
              previewFormat === 'story'
                ? 'aspect-9/16 max-w-sm'
                : 'aspect-4/5 max-w-xl'
            )}
          />
        </aside>
      </div>
    </div>
  )
}
