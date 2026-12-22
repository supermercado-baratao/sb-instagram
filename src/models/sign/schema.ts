import { z } from 'zod'

import { fontIdSchema } from '@/models/font/schema'
import { productIdSchema } from '@/models/product/schema'

import { type SignColorOverrides, signColorRoles } from './colors'
import { SIGN_PROFILE_NAME_MAX_LENGTH, type SignProfile } from './profile'
import type { SignSettings, SignSettingsContent } from './settings'
import { signBanners, signStyles } from './sign'
import {
  SIGN_LIST_MAX_LENGTH,
  SIGN_MAX_COPIES,
  type StoredSign,
  type StoredSignList
} from './sign-list'
import {
  DEFAULT_SIGN_SIZES,
  getSignSizeError,
  SIGN_SIZE_LIMITS,
  signLayouts,
  type SignSize,
  type SignSizeDraft,
  signSizeModes
} from './size'

export const signProfileSchema = z.object({
  name: z.string().trim().min(1).max(SIGN_PROFILE_NAME_MAX_LENGTH),
  textFontId: fontIdSchema.nullable(),
  numberFontId: fontIdSchema.nullable()
}) satisfies z.ZodType<SignProfile>

const storedSignSchema = z.object({
  productId: productIdSchema,
  priceInCents: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  style: z.enum(signStyles.map(({ id }) => id)),
  banner: z.enum(signBanners),
  size: z.string().min(1).max(120),
  templateId: z.string().max(120),
  copies: z.number().int().min(1).max(SIGN_MAX_COPIES),
  // A sign saved before #172 has none
  profile: signProfileSchema.nullable().default(null)
}) satisfies z.ZodType<StoredSign>

export const signListSchema = z.object({
  combineSizes: z.boolean(),
  signs: z.array(storedSignSchema).max(SIGN_LIST_MAX_LENGTH)
}) satisfies z.ZodType<StoredSignList>

// Read back one sign at a time, so a sign a later version no longer reads drops alone
export const storedSignListSchema = z
  .object({
    // Before #180 the whole list had one template
    templateId: z.string().optional(),
    // A list saved before #171 combines the sizes, like a new one
    combineSizes: z.boolean().default(true),
    signs: z.array(z.unknown())
  })
  .transform(({ templateId, combineSizes, signs }) => ({
    combineSizes,
    signs: signs.flatMap((sign) => {
      const parsed = storedSignSchema.safeParse(
        templateId !== undefined && sign instanceof Object
          ? { templateId, ...sign }
          : sign
      )
      return parsed.success ? [parsed.data] : []
    })
  }))

// Only the shape: the rules the form also shows by the fields are getSignSizesError's
const signSizeDraftSchema = z.object({
  id: z.string().min(1).max(120).nullable(),
  name: z.string().max(SIGN_SIZE_LIMITS.nameLength),
  orientation: z.enum(['landscape', 'portrait']),
  mode: z.enum(signSizeModes.map(({ id }) => id)),
  columns: z.number(),
  rows: z.number(),
  width: z.number(),
  height: z.number(),
  padding: z.number(),
  layout: z.enum(signLayouts.map(({ id }) => id))
}) satisfies z.ZodType<SignSizeDraft>

const hexColorSchema = z.string().regex(/^#[\da-f]{6}$/i)

const signColorOverridesSchema = z.partialRecord(
  z.enum(signColorRoles.map(({ id }) => id)),
  hexColorSchema
) satisfies z.ZodType<SignColorOverrides>

export const signSettingsContentSchema = z.object({
  sizes: z.array(signSizeDraftSchema).max(SIGN_SIZE_LIMITS.count),
  colors: z.record(z.string().max(120), signColorOverridesSchema)
}) satisfies z.ZodType<SignSettingsContent>

// Read back one size and one color at a time, so what a later version no longer reads drops alone,
// and a list left with no size goes back to the defaults
export const storedSignSettingsSchema = z
  .object({
    sizes: z.array(z.unknown()).optional(),
    colors: z.record(z.string(), z.unknown()).optional()
  })
  .transform(({ sizes = [], colors = {} }): SignSettings => {
    const known = sizes.flatMap((size) => {
      const parsed = signSizeDraftSchema.safeParse(size).data
      return parsed?.id && !getSignSizeError(parsed)
        ? [{ ...parsed, id: parsed.id } satisfies SignSize]
        : []
    })
    return {
      sizes: known.length > 0 ? known : DEFAULT_SIGN_SIZES,
      colors: Object.fromEntries(
        Object.entries(colors).map(([templateId, overrides]) => [
          templateId,
          Object.fromEntries(
            Object.entries(overrides instanceof Object ? overrides : {}).filter(
              ([role, color]) =>
                signColorRoles.some(({ id }) => id === role) &&
                hexColorSchema.safeParse(color).success
            )
          )
        ])
      )
    }
  })
