import { z } from 'zod'

import { fontIdSchema } from '@/models/font/schema'
import { productIdSchema } from '@/models/product/schema'

import { SIGN_PROFILE_NAME_MAX_LENGTH, type SignProfile } from './profile'
import { signBanners, signSizes, signStyles } from './sign'
import {
  SIGN_LIST_MAX_LENGTH,
  SIGN_MAX_COPIES,
  type StoredSign,
  type StoredSignList
} from './sign-list'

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
  size: z.enum(signSizes.map(({ id }) => id)),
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
