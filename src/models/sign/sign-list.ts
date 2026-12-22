import type { OfferItem, OfferPage } from '@/models/offer/offer'
import type { Product } from '@/models/product/product'

import { getSignProfileKey, type SignProfile } from './profile'
import {
  getSignKind,
  type SignBanner,
  type SignKind,
  type SignStyle
} from './sign'
import { getSignSize, type SignSize } from './size'

export const SIGN_MAX_COPIES = 50

export const SIGN_LIST_MAX_LENGTH = 300

export type SignItem = {
  product: Product
  // 0 while the store hasn't typed it, like an offer slot
  priceInCents: number
  style: SignStyle
  banner: SignBanner
  // The id of one of the store's sizes (#192)
  size: string
  // Whose colors it prints in, so one PDF mixes them (#180)
  templateId: string
  copies: number
  // A copy of the profile of who added it, null for none or a sign saved before #172
  profile: SignProfile | null
}

export type SignList = {
  // Off, each size takes its own sheets, as before #171
  combineSizes: boolean
  signs: SignItem[]
}

export type StoredSign = Omit<SignItem, 'product'> & { productId: string }

export type StoredSignList = {
  combineSizes: boolean
  signs: StoredSign[]
}

export type SignPriceSource = 'offer' | 'store-system'

export const DEFAULT_SIGN = {
  style: 'regular',
  banner: 'PROMOÇÃO'
} as const satisfies Partial<SignItem>

// The quarter sheet the store prints most, while it still has it
const DEFAULT_SIGN_SIZE_ID = 'paisagem-4'

// What the next signs come in with, picked before scanning: a product gets one sign per size (#180)
export type NewSignLook = Pick<SignItem, 'style' | 'banner' | 'templateId'> & {
  sizes: string[]
}

export const getInitialLook = (
  last: SignItem | undefined,
  templateId: string,
  sizes: SignSize[]
): NewSignLook => ({
  style: last?.style ?? DEFAULT_SIGN.style,
  banner: last?.banner ?? DEFAULT_SIGN.banner,
  sizes: [getSignSize(sizes, last?.size ?? DEFAULT_SIGN_SIZE_ID).id],
  templateId: last?.templateId ?? templateId
})

// A sign whose size the store removed since prints in the first one, like a removed template
export const withKnownSizes = <T extends Pick<SignItem, 'size'>>(
  signs: T[],
  sizes: SignSize[]
): T[] =>
  signs.map((sign) =>
    sizes.some(({ id }) => id === sign.size)
      ? sign
      : { ...sign, size: sizes[0].id }
  )

export const createSigns = (
  product: Product,
  { sizes, ...look }: NewSignLook,
  profile: SignProfile | null
): SignItem[] =>
  sizes.map((size) => ({
    product,
    priceInCents: 0,
    ...look,
    size,
    copies: 1,
    profile
  }))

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

export type OfferSignLook = Omit<NewSignLook, 'style'>

// A product that already has a sign of the size keeps it, so adding the offer twice never repeats
// one (#161), while another size still comes in (#180)
export const createOfferSigns = (
  items: OfferItem[],
  signs: SignItem[],
  look: OfferSignLook,
  profile: SignProfile | null
) => {
  const toKey = ({ product, size }: Pick<SignItem, 'product' | 'size'>) =>
    `${product.id} ${size}`
  const listed = new Set(signs.map((sign) => toKey(sign)))
  const added = items.flatMap(({ product, priceInCents }) =>
    createSigns(product, { ...look, style: 'promotion' }, profile)
      .filter((sign) => !listed.has(toKey(sign)))
      .map((sign) => ({ ...sign, priceInCents }))
  )
  return {
    signs: added,
    skipped: items.length * look.sizes.length - added.length
  }
}

export const toStoredSignList = ({
  combineSizes,
  signs
}: SignList): StoredSignList => ({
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
  size: string
  signs: T[]
}

// The order the sheets print in, so the list reads like the PDF (#170)
export const groupSignsBySize = <T extends SignItem>(
  signs: T[],
  sizes: SignSize[]
): SignGroup<T>[] =>
  sizes
    .map(({ id }) => ({
      size: id,
      signs: signs.filter((sign) => sign.size === id)
    }))
    .filter((group) => group.signs.length > 0)

export type SignChanges = Partial<
  Pick<
    SignItem,
    'style' | 'banner' | 'size' | 'templateId' | 'copies' | 'profile'
  >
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

export const getCommonKind = (signs: SignItem[]): SignKind | null => {
  const kinds = new Set(signs.map((sign) => getSignKind(sign)))
  return kinds.size === 1 ? (kinds.values().next().value ?? null) : null
}

// The profile every sign shares, compared by what they keep, or undefined when they differ
export const getCommonProfile = (signs: SignItem[]) => {
  const keys = new Set(signs.map(({ profile }) => getSignProfileKey(profile)))
  return keys.size === 1 ? (signs[0]?.profile ?? null) : undefined
}
