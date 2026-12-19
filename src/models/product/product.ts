import { CATALOG_IMAGE_EXTENSION } from '@/constants/catalog'

import { isValidEan } from './ean'

export type CodeType = 'ean' | 'internal'

// A product has no main code: a single photo may group variations sold under different codes
// (#49), and one code may be in several products, e.g. a single fragrance and the group (#55)
export type Product = {
  id: string
  codes: string[]
  // Without the brand (#181); getProductName joins the two
  description: string
  brand: string | null
  unit: string | null
  // How the radio ad speaks it; null falls back to suggestVoiceText (#72)
  voiceText: string | null
  // A price sign's text, written apart from the poster's (#159); null follows the description
  signName: string | null
  // Null follows the unit, which the poster may abbreviate ("4/30m" for "4 rolos de 30m")
  signUnit: string | null
  photo: string | null
}

export type ProductDetails = Pick<Product, 'description' | 'brand' | 'unit'>

type NamedProduct = Pick<Product, 'description' | 'brand'>

const isFilled = (text: string | null): text is string => Boolean(text?.trim())

const toWords = (text: string) =>
  ` ${text.trim().replaceAll(/\s+/g, ' ').toLocaleLowerCase('pt-BR')} `

export const hasBrandInDescription = ({ description, brand }: NamedProduct) => {
  if (!isFilled(brand)) return false
  return toWords(description).includes(toWords(brand))
}

// The product everywhere but on a price sign. A description that already names the brand, as every
// one did before #181, doesn't repeat it, and one hidden on the poster ("-") stays hidden
export const getProductName = (product: NamedProduct) => {
  const description = product.description.trim()
  const { brand } = product
  if (description === '-' || !isFilled(brand)) return description
  return hasBrandInDescription(product)
    ? description
    : `${description} ${brand.trim()}`
}

export const removeBrandFromDescription = ({
  description,
  brand
}: NamedProduct) => {
  const text = description.trim().replaceAll(/\s+/g, ' ')
  const start = toWords(text).indexOf(toWords(brand ?? ''))
  if (start === -1 || !isFilled(brand)) return text
  // The padding of both makes the start in the words the start in the text
  const end = start + toWords(brand).length - 2
  return `${text.slice(0, start)}${text.slice(end)}`
    .trim()
    .replaceAll(/\s+/g, ' ')
}

export type ProductFields = ProductDetails &
  Pick<Product, 'voiceText' | 'signName' | 'signUnit'>

export type ProductChange = {
  field: keyof ProductFields
  from: string | null
  to: string | null
}

const DETAIL_FIELDS = [
  'description',
  'brand',
  'unit',
  'voiceText',
  'signName',
  'signUnit'
] as const

export const getProductChanges = (
  current: ProductFields,
  next: ProductFields
): ProductChange[] =>
  DETAIL_FIELDS.filter((field) => current[field] !== next[field]).map(
    (field) => ({ field, from: current[field], to: next[field] })
  )

type SignSource = Pick<
  Product,
  'description' | 'brand' | 'unit' | 'signName' | 'signUnit'
>

export type SignText = {
  name: string
  // A regular sign shows it on its own line, a promotion one beside the name
  brand: string | null
  unit: string | null
}

export const getSignText = (product: SignSource): SignText => ({
  name: product.signName ?? product.description,
  brand: product.brand?.trim() || null,
  unit: product.signUnit ?? product.unit
})

// A sign text equal to the description or unit is stored as null, so it keeps following them
export const toStoredSignText = <T extends SignSource>(product: T): T => ({
  ...product,
  signName: product.signName === product.description ? null : product.signName,
  signUnit: product.signUnit === product.unit ? null : product.signUnit
})

// A community catalog product the store hasn't saved yet, found by any of its EANs
export type CatalogMatch = ProductDetails & {
  // Names the catalog files, so it locates the image
  ean: string
  codes: string[]
}

// USB scanners and copy-paste may bring surrounding or inner spaces, which a code never has
export const normalizeCode = (code: string) => code.replaceAll(/\s/g, '')

export const getCodeType = (code: string): CodeType =>
  isValidEan(code) ? 'ean' : 'internal'

// The code names the product photo file, so a separator or any other character outside this set
// could write or serve a file outside the photos folder. Codes saved before #157 may hold any of
// them, so stored data is read with this rule
const SAFE_CODE_PATTERN = /^[\w.-]+$/

export const isSafeCode = (code: string) => SAFE_CODE_PATTERN.test(code)

// A barcode (up to the GTIN-14 of a case) or the code of the checkout or the scale, the only ones a
// store uses and the ones the store system takes (#157)
const CODE_PATTERN = /^\d{1,14}$/

export const isValidCode = (code: string) => CODE_PATTERN.test(code)

export const INVALID_CODE_MESSAGE =
  'O código só pode ter números, até 14 dígitos.'

export const getInvalidCodeMessage = (code: string) =>
  `O código ${code} só pode ter números, até 14 dígitos.`

// Sorted, so two products with the same codes in any order compare equal
export const normalizeCodes = (codes: string[]) =>
  [
    ...new Set(codes.map((code) => normalizeCode(code)).filter(Boolean))
  ].toSorted((a, b) => a.localeCompare(b))

export const isSameCodeSet = (a: string[], b: string[]) => {
  const left = normalizeCodes(a)
  const right = normalizeCodes(b)
  return (
    left.length === right.length &&
    left.every((code, index) => code === right[index])
  )
}

// A product with one code keeps its photo under that code, so the photos folder stays readable.
// A group has no code of its own and uses its id, which never matches a code a store uses
export const getPhotoFileName = ({
  id,
  codes
}: Pick<Product, 'id' | 'codes'>) =>
  `${codes.length === 1 ? codes[0] : id}${CATALOG_IMAGE_EXTENSION}`

// Keep below serverActions.bodySizeLimit in next.config.ts, which also counts the form fields
export const PHOTO_MAX_MEGABYTES = 10

export const PRODUCTS_PAGE_SIZE = 50

export const PRODUCT_SUGGESTION_LIMIT = 8

export type ProductOrigin = 'store' | 'catalog'

// The catalog only lists the products the store hasn't saved, so the two never repeat
export type ProductListItem =
  | { origin: 'store'; product: Product }
  | { origin: 'catalog'; product: CatalogMatch }

// Outside the catalog is a subset of the store's products, which the catalog doesn't hold yet (#66)
export type ProductListFilter = ProductOrigin | 'all' | 'outside-catalog'

export type ProductPage = {
  items: ProductListItem[]
  total: number
  page: number
  pageCount: number
}
