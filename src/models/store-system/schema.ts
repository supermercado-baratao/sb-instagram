import { z } from 'zod'

const centsSchema = z.number().int()

const productCodeSchema = z.object({
  code: z.string(),
  unit: z.string().nullable(),
  quantity: z.number()
})

// vr-api sends null for what the store's system has no value for (#155)
const storeSchema = z.object({
  active: z.boolean(),
  priceInCents: centsSchema.nullable(),
  nextDayPriceInCents: centsSchema.nullable(),
  costInCents: centsSchema.nullable()
})

const storeSystemProductSchema = z.object({
  id: z.number(),
  description: z.string(),
  shortDescription: z.string().nullable(),
  unit: z.string().nullable(),
  codes: z.array(productCodeSchema),
  store: storeSchema.nullable()
})

// The contract of `GET <url>/products/codes/<code>` (#154), also the `match` of the offer check
// (#155). Only `store` is read here, but an answer that breaks the rest counts as a failure too
export const storeSystemMatchSchema = z.object({
  matchedBy: z.enum(['barcode', 'id']),
  // Null when the code matched the product's id
  matchedCode: productCodeSchema.nullable(),
  product: storeSystemProductSchema
})

export type StoreSystemMatch = z.infer<typeof storeSystemMatchSchema>

// From the worst to the best, the order the item's status is picked by
export const offerCheckStatuses = [
  'not_found',
  'not_in_store',
  'inactive',
  'price_mismatch',
  'next_day_price_differs',
  'below_cost',
  'ok'
] as const

export type OfferCheckStatus = (typeof offerCheckStatuses)[number]

const offerCheckStatusSchema = z.enum(offerCheckStatuses)

const offerCheckSuggestionSchema = z.object({
  code: z.string(),
  product: storeSystemProductSchema
})

const offerCheckCodeSchema = z.object({
  code: z.string(),
  status: offerCheckStatusSchema,
  match: storeSystemMatchSchema.nullable(),
  suggestions: z.array(offerCheckSuggestionSchema)
})

const offerCheckItemSchema = z.object({
  status: offerCheckStatusSchema,
  results: z.array(offerCheckCodeSchema)
})

// The contract of `POST <url>/offers/validate` (#155). The summary is left out, since the editor
// counts the items it still shows
export const offerCheckResponseSchema = z.object({
  items: z.array(offerCheckItemSchema)
})

export type OfferCheckResponse = z.infer<typeof offerCheckResponseSchema>

// Local addresses (192.168.0.10, localhost) are the usual ones, so the hostname isn't checked
const httpUrlSchema = z.url({ protocol: /^https?$/ })

export const storeSystemSettingsSchema = z.object({
  // Blank turns the store system off
  url: z
    .string()
    .trim()
    .max(500)
    .refine((url) => url === '' || httpUrlSchema.safeParse(url).success, {
      error: 'Digite o endereço completo, como http://192.168.0.10:3333.'
    }),
  // Blank keeps the saved key, which the form never shows
  apiKey: z.string().trim().max(500),
  removeApiKey: z.boolean().default(false),
  // The store has no such system, so nothing about it is offered (#182)
  unused: z.boolean().default(false)
})

export const productIdsSchema = z.array(z.uuid()).max(500)

// The products the offer check sends, each with the one price it has across the offer (#93)
export const offerCheckRequestSchema = z
  .array(
    z.object({
      productId: z.uuid(),
      priceInCents: z.number().int().positive()
    })
  )
  .max(500)
