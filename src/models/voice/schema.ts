import { z } from 'zod'

// Both go into the service's URL or body, so only the characters its ids use pass
const voiceIdSchema = z.string().regex(/^[\w-]{1,100}$/)

const voiceModelIdSchema = z.string().regex(/^[\w.-]{1,100}$/)

export const voiceSchema = z.object({
  id: voiceIdSchema,
  name: z.string().trim().min(1).max(200)
})

export const voicePreferenceSchema = z.object({
  voice: voiceSchema.nullable().default(null),
  modelId: voiceModelIdSchema.nullable().default(null)
})

const apiKeyFields = {
  // Blank keeps the saved key, which the form never shows. A header can't hold anything else
  apiKey: z
    .string()
    .trim()
    .max(500)
    .regex(/^[!-~]*$/, {
      error: 'A chave tem um caractere inválido. Copie a chave de novo.'
    }),
  removeApiKey: z.boolean().default(false)
}

export const voiceConnectionSchema = z.object(apiKeyFields)

export const voiceSettingsSchema = z.object({
  ...apiKeyFields,
  voice: voiceSchema.nullable(),
  modelId: voiceModelIdSchema
})

export const generateVoiceSchema = z.object({
  generationId: z.number().int().positive(),
  block: z.number().int().nonnegative(),
  voice: voiceSchema,
  modelId: voiceModelIdSchema
})

const modelSchema = z.object({
  model_id: z.string(),
  name: z.string().nullish(),
  can_do_text_to_speech: z.boolean().nullish(),
  maximum_text_length_per_request: z.number().nullish()
})

// https://elevenlabs.io/docs/api-reference/models/list
export const modelsResponseSchema = z.array(modelSchema)

const listedVoiceSchema = z.object({
  voice_id: z.string(),
  name: z.string().nullish(),
  preview_url: z.string().nullish()
})

// https://elevenlabs.io/docs/api-reference/voices/search
export const voicesResponseSchema = z.object({
  voices: z.array(listedVoiceSchema),
  has_more: z.boolean().nullish(),
  next_page_token: z.string().nullish()
})
