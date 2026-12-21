import { z } from 'zod'

export const assembleCommercialSchema = z.object({
  generationId: z.number().int().positive()
})
