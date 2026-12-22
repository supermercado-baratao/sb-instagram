import { POSTER_SIZE } from '@/constants/poster'

import type { PosterPartColorOverrides } from './part-colors'

export type Brand = {
  name: string
  logo: string | null
  slogan: string
  instagram: string
}

// Templates are instance data: each store creates as many as it wants (e.g. "Mercado",
// "Açougue", "Hortifrúti"), so there is no fixed list of template ids in code.
export type PosterTemplate = {
  id: string
  name: string
  colors: {
    primary: string
    accent: string
  }
  // The parts the store painted apart from the two colors (#107), absent for none
  partColors?: PosterPartColorOverrides
}

// The id is stored with the offer, so never rename one
export const offerThemes = [
  { id: 'store', name: 'Cores da loja' },
  { id: 'black-friday', name: 'Black Friday' },
  { id: 'christmas', name: 'Natal' }
] as const

export type OfferTheme = (typeof offerThemes)[number]['id']

export const DEFAULT_OFFER_THEME: OfferTheme = 'store'

export const getOfferThemeName = (theme: OfferTheme) =>
  offerThemes.find(({ id }) => id === theme)?.name ?? theme

export const isOfferTheme = (value: unknown): value is OfferTheme =>
  offerThemes.some(({ id }) => id === value)

type SeasonalOfferTheme = Exclude<OfferTheme, 'store'>

const seasonalTemplate = (
  id: SeasonalOfferTheme,
  primary: string,
  accent: string
): PosterTemplate => ({
  id,
  name: getOfferThemeName(id),
  colors: { primary, accent }
})

// A seasonal theme has its own colors whatever the brand, all from Tailwind's palette
const SEASONAL_TEMPLATES: Record<SeasonalOfferTheme, PosterTemplate> = {
  // neutral-950 and red-600
  'black-friday': seasonalTemplate(
    'black-friday',
    'oklch(14.5% 0 0)',
    'oklch(57.7% 0.245 27.325)'
  ),
  // red-700 and green-700, the colors of the Christmas notice
  christmas: seasonalTemplate(
    'christmas',
    'oklch(50.5% 0.213 27.518)',
    'oklch(52.7% 0.154 150.069)'
  )
}

// Each page keeps its template under a seasonal theme, so choosing the store's colors again
// brings it back (#150)
export const getOfferTemplate = (
  theme: OfferTheme,
  pageTemplate: PosterTemplate
) => (theme === 'store' ? pageTemplate : SEASONAL_TEMPLATES[theme])

export type CodeType = 'ean' | 'internal'

export type Product = {
  code: string
  codeType: CodeType
  description: string
  unit: string
  image: string | null
}

export type OfferProduct = Product & {
  // Integer cents avoid floating-point rounding when prices are formatted or summed
  priceInCents: number
}

export type Offer = {
  theme: OfferTheme
  validUntil: string
  highlightTitle: string
  highlightMessage: string
}

export type PosterLayout = 12 | 9 | 6 | 4 | 3

export type PosterLayoutConfig = {
  id: PosterLayout
  columns: 1 | 2 | 3 | 4
  rows: number
  scale: number
  orientation: 'vertical' | 'horizontal'
}

// A page always keeps PAGE_PRODUCT_COUNT products and the layout only decides how many are shown,
// so switching to a smaller layout and back never loses what was filled in
export const PAGE_PRODUCT_COUNT = 12

export type Page = {
  templateId: string
  layout: PosterLayout
  products: OfferProduct[]
}

export const posterFormats = [
  { id: 'feed', name: 'Feed (4:5)', size: POSTER_SIZE },
  // Stories and Reels covers fill the phone screen at 9:16
  { id: 'story', name: 'Stories (9:16)', size: { width: 1080, height: 1920 } }
] as const

export type PosterFormat = (typeof posterFormats)[number]['id']

export const DEFAULT_POSTER_FORMAT: PosterFormat = 'feed'

export const isPosterFormat = (value: unknown): value is PosterFormat =>
  posterFormats.some(({ id }) => id === value)

export const getPosterFormatSize = (format: PosterFormat) =>
  (posterFormats.find(({ id }) => id === format) ?? posterFormats[0]).size

// Instagram covers about 250 px at the top and bottom of a story with the profile and the reply
// field, so a story keeps its content out of them
export const STORY_SAFE_MARGINS = { top: 230, bottom: 250 }

// The feed keeps its own margins, so an offer art generated before #142 stays the same
const posterPaddings: Record<PosterFormat, { top: number; bottom: number }> = {
  feed: { top: 26, bottom: 22 },
  story: STORY_SAFE_MARGINS
}

export const getPosterPadding = (format: PosterFormat) => posterPaddings[format]

export const posterLayouts: PosterLayoutConfig[] = [
  { id: 12, columns: 4, rows: 3, scale: 0.8, orientation: 'vertical' },
  { id: 9, columns: 3, rows: 3, scale: 1, orientation: 'vertical' },
  { id: 6, columns: 3, rows: 2, scale: 1.15, orientation: 'vertical' },
  { id: 4, columns: 2, rows: 2, scale: 1.4, orientation: 'vertical' },
  { id: 3, columns: 1, rows: 3, scale: 1.3, orientation: 'horizontal' }
]

export const DEFAULT_POSTER_LAYOUT: PosterLayout = 9

export const isPosterLayout = (value: unknown): value is PosterLayout =>
  posterLayouts.some((layout) => layout.id === value)

// The diameter is the one of the 9-product layout, and the others follow their own scale. Each card
// of a page takes the same size, so the poster stays even (#134)
export const priceTagSizes = [
  { id: 'small', name: 'Pequeno', diameter: 110 },
  { id: 'medium', name: 'Médio', diameter: 125 },
  { id: 'large', name: 'Grande', diameter: 140 },
  { id: 'extra-large', name: 'Extra grande', diameter: 160 }
] as const

export type PriceTagSize = (typeof priceTagSizes)[number]['id']

export const DEFAULT_PRICE_TAG_SIZE: PriceTagSize = 'large'

export const isPriceTagSize = (value: unknown): value is PriceTagSize =>
  priceTagSizes.some((size) => size.id === value)

export const getPriceTagDiameter = (size: PriceTagSize) =>
  (priceTagSizes.find(({ id }) => id === size) ?? priceTagSizes[0]).diameter

export const getPosterLayout = (layout: PosterLayout) =>
  posterLayouts.find((config) => config.id === layout) ?? posterLayouts[0]

export const getVisibleProducts = (page: Pick<Page, 'layout' | 'products'>) =>
  page.products.slice(0, page.layout)

// A template can be deleted while pages still point to it, so they fall back to the first one
export const getPageTemplate = (
  templates: PosterTemplate[],
  templateId: string
): PosterTemplate | undefined =>
  templates.find((template) => template.id === templateId) ?? templates[0]

// An empty field shows the placeholder, so hiding a line needs an explicit marker
const HIDDEN_FIELD_MARKER = '-'

export const isHiddenField = (value: string) =>
  value.trim() === HIDDEN_FIELD_MARKER

// Never above 1, since an enlarged poster would show blurrier photos than the PNG
type Size = { width: number; height: number }

export const getPosterFitScale = (
  { width, height }: Size,
  size: Size = POSTER_SIZE
) => Math.min(1, width / size.width, height / size.height)

// Returns null when the field is hidden, so the poster drops the whole line
export const resolvePosterField = (value: string, placeholder: string) =>
  isHiddenField(value) ? null : value.trim() || placeholder

export const splitPrice = (priceInCents: number) => ({
  integer: String(Math.trunc(priceInCents / 100)),
  decimal: String(priceInCents % 100).padStart(2, '0')
})
