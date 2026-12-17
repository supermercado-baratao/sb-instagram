import { z } from 'zod'

export const saveVersionSchema = z.number().int().nonnegative().nullable()
