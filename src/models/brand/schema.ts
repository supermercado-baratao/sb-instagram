import { z } from 'zod'

import {
  isPosterPartRole,
  type PosterPartColorOverrides,
  posterPartRoles
} from '@/models/poster/part-colors'

const hexColorSchema = z.string().regex(/^#[\da-f]{6}$/i)

const partColorsSchema = z.partialRecord(
  z.enum(posterPartRoles.map(({ id }) => id)),
  hexColorSchema
) satisfies z.ZodType<PosterPartColorOverrides>

const templateDraftSchema = z.object({
  // A template added in the settings form has no id until the server assigns one
  id: z.string().nullable(),
  name: z.string(),
  colors: z.object({ primary: z.string(), accent: z.string() }),
  partColors: partColorsSchema.optional()
})

// Only the shape: the rules the form also shows by the fields are getBrandContentError's
export const brandContentSchema = z.object({
  name: z.string(),
  slogan: z.string(),
  instagram: z.string(),
  templates: z.array(templateDraftSchema)
})

export type BrandContentInput = z.input<typeof brandContentSchema>

// The stored JSON may hold anything, so a part or color it no longer reads is dropped alone
export const storedPartColorsSchema = z
  .unknown()
  .transform((value): PosterPartColorOverrides | undefined => {
    if (typeof value !== 'object' || value === null) return
    const parts = Object.entries(value).filter(
      ([role, color]) =>
        isPosterPartRole(role) && hexColorSchema.safeParse(color).success
    )
    return parts.length > 0 ? Object.fromEntries(parts) : undefined
  })
