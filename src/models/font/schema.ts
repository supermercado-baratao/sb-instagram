import { z } from 'zod'

import type { SignFontMetrics } from '@/models/sign/fit-line'

export const fontIdSchema = z.uuid()

const emSchema = z.number().nonnegative().max(10)

// Read back from the database, which may hold anything
export const fontMetricsSchema = z.object({
  advances: z.record(z.string(), emSchema),
  fallbackAdvance: emSchema,
  ascents: z.record(z.string(), emSchema),
  descents: z.record(z.string(), emSchema),
  fallbackAscent: emSchema
}) satisfies z.ZodType<SignFontMetrics>
