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

const DEFAULT_SIGN = {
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
