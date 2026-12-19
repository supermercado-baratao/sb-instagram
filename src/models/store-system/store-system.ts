import {
  formatPrice,
  getOfferCheckItems,
  type OfferItem,
  type OfferPage
} from '@/models/offer/offer'
import { isSameCodeSet } from '@/models/product/product'

import {
  type OfferCheckResponse,
  type OfferCheckStatus,
  offerCheckStatuses,
  type StoreSystemMatch
} from './schema'

// Today's price, the one at the checkout (#154). A product the store doesn't sell has none
// `setup` still shows what depends on the system, with what is missing; `unused` hides it (#182)
export type StoreSystemStatus = 'on' | 'setup' | 'unused'

export const getStorePrice = ({ product: { store } }: StoreSystemMatch) =>
  store?.active && store.priceInCents !== null && store.priceInCents > 0
    ? store.priceInCents
    : undefined

export type PriceRefreshCounts = {
  // Products the system priced, and those whose price it changed
  found: number
  changed: number
  // Not found, not sold by the store or inactive: they keep their price
  missing: number
  // The system failed on them, so they keep their price too
  failed: number
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

export const describePriceRefresh = ({
  found,
  changed,
  missing,
  failed
}: PriceRefreshCounts) => {
  const parts =
    found === 0
      ? ['Nenhum produto da oferta tem preço no sistema da loja.']
      : [
          `${plural(found, 'preço conferido', 'preços conferidos')} com o sistema da loja, ${
            changed === 0
              ? 'nenhum mudou'
              : `${changed} ${changed === 1 ? 'mudou' : 'mudaram'}`
          }.`
        ]
  if (found > 0 && missing > 0) {
    parts.push(
      `${plural(missing, 'produto não encontrado ou inativo manteve', 'produtos não encontrados ou inativos mantiveram')} o preço.`
    )
  }
  if (failed > 0) {
    parts.push(
      `Não foi possível consultar ${plural(failed, 'produto', 'produtos')}, que ${failed === 1 ? 'manteve' : 'mantiveram'} o preço.`
    )
  }
  return parts.join(' ')
}

export type OfferCheckCode = {
  code: string
  status: OfferCheckStatus
  // What the store's system holds for the code, when it knows it
  storePriceInCents: number | null
  nextDayPriceInCents: number | null
  costInCents: number | null
  // Codes one digit away from an EAN the system doesn't know
  suggestions: { code: string; description: string }[]
}

export type OfferCheckItem = {
  productId: string
  // The price and codes that were checked, so the result only stands while they stay (#155)
  priceInCents: number
  codes: string[]
  status: OfferCheckStatus
  results: OfferCheckCode[]
}

export type OfferCheckRequestItem = Pick<
  OfferCheckItem,
  'productId' | 'priceInCents' | 'codes'
>

// The answer keeps the order of the request
export const toOfferCheckItems = (
  request: OfferCheckRequestItem[],
  response: OfferCheckResponse
): OfferCheckItem[] =>
  request.map((item, index) => {
    const { status, results } = response.items[index]
    return {
      ...item,
      status,
      results: results.map(({ code, status, match, suggestions }) => ({
        code,
        status,
        storePriceInCents: match?.product.store?.priceInCents ?? null,
        nextDayPriceInCents: match?.product.store?.nextDayPriceInCents ?? null,
        costInCents: match?.product.store?.costInCents ?? null,
        suggestions: suggestions.map(({ code, product }) => ({
          code,
          description: product.description
        }))
      }))
    }
  })

export type OfferCheckLevel = 'ok' | 'warning' | 'error'

// The price on the poster is right today in these, so the store may publish as it is
const WARNING_STATUSES = new Set<OfferCheckStatus>([
  'next_day_price_differs',
  'below_cost'
])

export const getOfferCheckLevel = (
  status: OfferCheckStatus
): OfferCheckLevel => {
  if (status === 'ok') return 'ok'
  return WARNING_STATUSES.has(status) ? 'warning' : 'error'
}

const describePrice = (label: string, priceInCents: number | null) =>
  priceInCents === null ? undefined : `${label} R$ ${formatPrice(priceInCents)}`

const describeCode = ({
  status,
  storePriceInCents,
  nextDayPriceInCents,
  costInCents
}: OfferCheckCode) => {
  switch (status) {
    case 'not_found': {
      return 'Código não encontrado no sistema da loja.'
    }
    case 'not_in_store': {
      return 'Produto sem cadastro nesta loja no sistema.'
    }
    case 'inactive': {
      return 'Produto inativo no sistema da loja.'
    }
    case 'price_mismatch': {
      const price = describePrice('Preço no caixa:', storePriceInCents)
      return price ? `${price}.` : 'O preço no caixa é outro.'
    }
    case 'next_day_price_differs': {
      const price = describePrice(
        'Amanhã o preço no caixa muda para',
        nextDayPriceInCents
      )
      return price ? `${price}.` : 'Amanhã o preço no caixa muda.'
    }
    case 'below_cost': {
      const cost = describePrice('Abaixo do custo, de', costInCents)
      return cost ? `${cost}.` : 'Abaixo do custo.'
    }
    case 'ok': {
      return 'Confere com o sistema da loja.'
    }
  }
}

const getSeverity = (status: OfferCheckStatus) =>
  offerCheckStatuses.indexOf(status)

// One line per code with a problem, the worst first, naming the code when the product has more
export const describeOfferCheckItem = (item: OfferCheckItem) => {
  if (item.status === 'ok') return ['Preço confere com o sistema da loja.']
  const problems = item.results
    .filter((result) => result.status !== 'ok')
    .toSorted((a, b) => getSeverity(a.status) - getSeverity(b.status))
  return problems.map((result) =>
    item.codes.length > 1
      ? `Código ${result.code}: ${describeCode(result)}`
      : describeCode(result)
  )
}

const statusCounts: Record<OfferCheckStatus, [string, string]> = {
  ok: ['ok', 'ok'],
  below_cost: ['abaixo do custo', 'abaixo do custo'],
  next_day_price_differs: ['com outro preço amanhã', 'com outro preço amanhã'],
  price_mismatch: ['com preço diferente', 'com preço diferente'],
  inactive: ['inativo', 'inativos'],
  not_in_store: ['sem cadastro na loja', 'sem cadastro na loja'],
  not_found: ['não encontrado', 'não encontrados']
}

const joinList = (parts: string[]) =>
  parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} e ${parts.at(-1)}`
    : (parts[0] ?? '')

// "12 ok, 2 com preço diferente e 1 não encontrado", from the best status to the worst
export const describeOfferCheck = (items: OfferCheckItem[]) => {
  const parts = offerCheckStatuses.toReversed().flatMap((status) => {
    const count = items.filter((item) => item.status === status).length
    if (count === 0) return []
    const [one, many] = statusCounts[status]
    return [`${count} ${count === 1 ? one : many}`]
  })
  return `${joinList(parts)}.`
}

export type OfferChecks = Record<string, OfferCheckItem>

// A result only stands while the slot keeps the product, codes and price that were checked (#155)
export const findOfferCheck = (
  checks: OfferChecks | undefined,
  { product, priceInCents }: OfferItem
) => {
  const check = checks?.[product.id]
  return check &&
    check.priceInCents === priceInCents &&
    isSameCodeSet(check.codes, product.codes)
    ? check
    : undefined
}

// The results the posters still show, and how many products changed since the check
export const getCurrentOfferChecks = (
  checks: OfferChecks,
  pages: OfferPage[]
) => {
  const current = getOfferCheckItems(pages).flatMap((item) => {
    const check = findOfferCheck(checks, item)
    return check ? [check] : []
  })
  return {
    current,
    changed: Object.keys(checks).length - current.length
  }
}
