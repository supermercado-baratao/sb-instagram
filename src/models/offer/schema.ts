import { z } from 'zod'

import {
  DEFAULT_OFFER_THEME,
  DEFAULT_PRICE_TAG_SIZE,
  isOfferTheme,
  isPosterLayout,
  isPriceTagSize,
  type OfferTheme,
  PAGE_PRODUCT_COUNT,
  type PosterLayout,
  type PriceTagSize
} from '@/models/poster/poster'
import { productIdSchema, productSchema } from '@/models/product/schema'

import { ISO_DATE_PATTERN } from './offer'

const themeSchema = z.custom<OfferTheme>((value) => isOfferTheme(value))

const layoutSchema = z.custom<PosterLayout>((value) => isPosterLayout(value))

const priceTagSizeSchema = z.custom<PriceTagSize>((value) =>
  isPriceTagSize(value)
)

const priceSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)

const slotSchema = z
  .object({
    // The editor sends the whole product, but saving only keeps its id
    product: productSchema.extend({
      voiceText: z.string().nullable().default(null),
      signName: z.string().nullable().default(null),
      signBrand: z.string().nullable().default(null),
      signUnit: z.string().nullable().default(null)
    }),
    priceInCents: priceSchema
  })
  .nullable()

const pageSchema = z.object({
  templateId: z.string(),
  layout: layoutSchema,
  priceTagSize: priceTagSizeSchema,
  slots: z.array(slotSchema).length(PAGE_PRODUCT_COUNT)
})

// A Server Action is a public endpoint, so the editor's content is checked again on the server
export const offerContentSchema = z.object({
  theme: themeSchema,
  validUntil: z.string().regex(ISO_DATE_PATTERN).nullable(),
  highlightTitle: z.string(),
  highlightMessage: z.string(),
  pages: z.array(pageSchema).min(1)
})

const snapshotItemSchema = z.object({
  position: z
    .number()
    .int()
    .min(0)
    .max(PAGE_PRODUCT_COUNT - 1),
  productId: productIdSchema,
  priceInCents: priceSchema
})

const snapshotPageSchema = z.object({
  templateId: z.string(),
  layout: layoutSchema,
  // A copy stored before #134 has no size
  priceTagSize: priceTagSizeSchema.default(DEFAULT_PRICE_TAG_SIZE),
  items: z.array(snapshotItemSchema)
})

// The stored copy is JSON, so one written by a future version or edited by hand is never restored
export const offerSnapshotSchema = z.object({
  // A copy stored before #150 has no theme
  theme: themeSchema.default(DEFAULT_OFFER_THEME),
  validUntil: z.string().nullable(),
  highlightTitle: z.string(),
  highlightMessage: z.string(),
  pages: z.array(snapshotPageSchema).min(1)
})

// Generations keep the version they were recorded with, so an imported one may hold any of them.
// Only what the app reads back (the validity) is checked, the rest is the store's file
export const storedOfferExportSchema = z.looseObject({
  version: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  validUntil: z.string().nullable(),
  pages: z.array(z.unknown())
})
