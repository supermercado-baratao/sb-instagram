import type { OfferItem, OfferPage } from '@/models/offer/offer'
import type { Product } from '@/models/product/product'

import {
  getSignSize,
  getSignsPerSheet,
  type SignBanner,
  type SignSizeId,
  signSizes,
  type SignStyle
} from './sign'

export const SIGN_MAX_COPIES = 50

export const SIGN_LIST_MAX_LENGTH = 300

export type SignItem = {
  product: Product
  // 0 while the store hasn't typed it, like an offer slot
  priceInCents: number
  style: SignStyle
  banner: SignBanner
  size: SignSizeId
  copies: number
}

export type SignList = {
  templateId: string
  signs: SignItem[]
}

export type StoredSign = Omit<SignItem, 'product'> & { productId: string }

export type StoredSignList = {
  templateId: string
  signs: StoredSign[]
}

export type SignPriceSource = 'offer' | 'store-system'

export const DEFAULT_SIGN = {
  style: 'regular',
  banner: 'PROMOÇÃO',
  size: 'paisagem-4'
} as const satisfies Partial<SignItem>

// A new sign repeats the last one's look, since a store usually prints a batch of the same kind
export const createSign = (
  product: Product,
  previous?: SignItem
): SignItem => ({
  product,
  priceInCents: 0,
  style: previous?.style ?? DEFAULT_SIGN.style,
  banner: previous?.banner ?? DEFAULT_SIGN.banner,
  size: previous?.size ?? DEFAULT_SIGN.size,
  copies: 1
})

// The products the posters show (#117 leaves out the ones past the layout, like the generation's
// JSON), each once with the first price shown, like findProductPrice
export const getOfferSignItems = (pages: OfferPage[]): OfferItem[] => {
  const items = new Map<string, OfferItem>()
  for (const page of pages) {
    for (const slot of page.slots.slice(0, page.layout)) {
      if (slot && !items.has(slot.product.id)) items.set(slot.product.id, slot)
    }
  }
  return items.values().toArray()
}

export type OfferSignLook = Pick<SignItem, 'size' | 'banner'>

// A product already in the list keeps its sign, so adding the offer twice never repeats one (#161)
export const createOfferSigns = (
  items: OfferItem[],
  signs: SignItem[],
  { size, banner }: OfferSignLook
) => {
  const listed = new Set(signs.map(({ product }) => product.id))
  const added = items
    .filter(({ product }) => !listed.has(product.id))
    .map(({ product, priceInCents }): SignItem => ({
      product,
      priceInCents,
      style: 'promotion',
      banner,
      size,
      copies: 1
    }))
  return { signs: added, skipped: items.length - added.length }
}

export const toStoredSignList = ({
  templateId,
  signs
}: SignList): StoredSignList => ({
  templateId,
  signs: signs.map(({ product, ...sign }) => ({
    productId: product.id,
    ...sign
  }))
})

export const isSameSignList = (first: SignList, second: SignList) =>
  JSON.stringify(toStoredSignList(first)) ===
  JSON.stringify(toStoredSignList(second))

export const findSignWithoutPrice = (signs: SignItem[]) =>
  signs.findIndex(({ priceInCents }) => priceInCents <= 0)

export type SignSheetPlan = {
  size: SignSizeId
  signs: SignItem[]
}

// Grouped by size in the order of the sizes, each sign repeated by its copies and the sheets
// filled in the list's order, so a sheet only has empty places at the end of its size
export const getSignSheets = (signs: SignItem[]): SignSheetPlan[] =>
  signSizes.flatMap(({ id }) => {
    const copies = signs
      .filter((sign) => sign.size === id)
      .flatMap((sign) => Array.from({ length: sign.copies }, () => sign))
    const perSheet = getSignsPerSheet(getSignSize(id))
    return Array.from(
      { length: Math.ceil(copies.length / perSheet) },
      (_, index) => ({
        size: id,
        signs: copies.slice(index * perSheet, (index + 1) * perSheet)
      })
    )
  })

export const describeSheetCount = (signs: SignItem[]) => {
  const count = getSignSheets(signs).length
  return count === 1 ? '1 folha' : `${count} folhas`
}

export type SignGroup<T extends SignItem = SignItem> = {
  size: SignSizeId
  signs: T[]
}

// The order the sheets print in, so the list reads like the PDF (#170)
export const groupSignsBySize = <T extends SignItem>(
  signs: T[]
): SignGroup<T>[] =>
  signSizes
    .map(({ id }) => ({
      size: id,
      signs: signs.filter((sign) => sign.size === id)
    }))
    .filter((group) => group.signs.length > 0)

export type SignChanges = Partial<
  Pick<SignItem, 'style' | 'banner' | 'size' | 'copies'>
>

// A banner also goes to a regular sign, which keeps it for when it turns into a promotion
export const applySignChanges = <T extends SignItem>(
  signs: T[],
  isTarget: (sign: T) => boolean,
  changes: SignChanges
): T[] => signs.map((sign) => (isTarget(sign) ? { ...sign, ...changes } : sign))

export const describeSignCount = (count: number) =>
  count === 1 ? '1 placa' : `${count} placas`

// The value every sign shares, or null when they differ
export const getCommonValue = <K extends keyof SignChanges>(
  signs: SignItem[],
  key: K
) => {
  const values = new Set(signs.map((sign) => sign[key]))
  return values.size === 1 ? (values.values().next().value ?? null) : null
}
