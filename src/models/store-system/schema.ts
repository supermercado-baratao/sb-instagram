import { z } from 'zod'

const centsSchema = z.number().int()

const productCodeSchema = z.object({
  code: z.string(),
  unit: z.string(),
  quantity: z.number()
})

const storeSchema = z.object({
  active: z.boolean(),
  priceInCents: centsSchema,
  nextDayPriceInCents: centsSchema,
  costInCents: centsSchema
})

// The contract of `GET <url>/products/codes/<code>` (#154), also the `match` of the offer check
// (#155). Only `store` is read here, but an answer that breaks the rest counts as a failure too
export const storeSystemMatchSchema = z.object({
  matchedBy: z.enum(['barcode', 'id']),
  matchedCode: productCodeSchema,
  product: z.object({
    id: z.number(),
    description: z.string(),
    shortDescription: z.string(),
    unit: z.string(),
    codes: z.array(productCodeSchema),
    store: storeSchema.nullable()
  })
})

export type StoreSystemMatch = z.infer<typeof storeSystemMatchSchema>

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
  removeApiKey: z.boolean().default(false)
})

export const productIdsSchema = z.array(z.uuid()).max(500)
