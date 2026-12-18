import type { OfferItem, OfferPage } from '@/models/offer/offer'
import type { Product } from '@/models/product/product'

import { getSignProfileKey, type SignProfile } from './profile'
import {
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
  // A copy of the profile of who added it, null for none or a sign saved before #172
  profile: SignProfile | null
}

export type SignList = {
  templateId: string
  // Off, each size takes its own sheets, as before #171
  combineSizes: boolean
  signs: SignItem[]
}

export type StoredSign = Omit<SignItem, 'product'> & { productId: string }

export type StoredSignList = {
  templateId: string
  combineSizes: boolean
  signs: StoredSign[]
}

export type SignPriceSource = 'offer' | 'store-system'

export const DEFAULT_SIGN = {
  style: 'regular',
  banner: 'PROMOÇÃO',
  size: 'paisagem-4'
} as const satisfies Partial<SignItem>

// A new sign repeats the last one's look, since a store usually prints a batch of the same kind,
// and takes the profile of who adds it
export const createSign = (
  product: Product,
  previous: SignItem | undefined,
  profile: SignProfile | null
): SignItem => ({
  product,
  priceInCents: 0,
  style: previous?.style ?? DEFAULT_SIGN.style,
  banner: previous?.banner ?? DEFAULT_SIGN.banner,
  size: previous?.size ?? DEFAULT_SIGN.size,
  copies: 1,
  profile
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
  { size, banner }: OfferSignLook,
  profile: SignProfile | null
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
      copies: 1,
      profile
    }))
  return { signs: added, skipped: items.length - added.length }
}

export const toStoredSignList = ({
  templateId,
  combineSizes,
  signs
}: SignList): StoredSignList => ({
  templateId,
  combineSizes,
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
  Pick<SignItem, 'style' | 'banner' | 'size' | 'copies' | 'profile'>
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
export const getCommonValue = <K extends Exclude<keyof SignChanges, 'profile'>>(
  signs: SignItem[],
  key: K
) => {
  const values = new Set(signs.map((sign) => sign[key]))
  return values.size === 1 ? (values.values().next().value ?? null) : null
}

// The profile every sign shares, compared by what they keep, or undefined when they differ
export const getCommonProfile = (signs: SignItem[]) => {
  const keys = new Set(signs.map(({ profile }) => getSignProfileKey(profile)))
  return keys.size === 1 ? (signs[0]?.profile ?? null) : undefined
}
