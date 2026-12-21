import { z } from 'zod'

export const trackIdSchema = z.uuid()

export const trackUpdateSchema = z.object({
  id: trackIdSchema,
  name: z
    .string()
    .trim()
    .min(1, { error: 'Dê um nome à trilha.' })
    .max(100, { error: 'Use até 100 caracteres.' }),
  introMs: z.number().int().nonnegative()
})
