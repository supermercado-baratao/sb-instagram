import { z } from 'zod'

import { signProfileSchema } from '@/models/sign/schema'
import { voicePreferenceSchema } from '@/models/voice/schema'

import type { UserProfiles } from './profile'

// A profile saved before #73 has no voice, and so follows the store's
const userProfileSchema = signProfileSchema.extend({
  id: z.string().min(1),
  ...voicePreferenceSchema.shape
})

// Read back from localStorage, which may hold anything. A profile that breaks it drops alone
export const userProfilesSchema = z
  .object({
    profiles: z.array(z.unknown()),
    currentId: z.unknown()
  })
  .transform(({ profiles, currentId }): UserProfiles => {
    const valid = profiles.flatMap((profile) => {
      const parsed = userProfileSchema.safeParse(profile)
      return parsed.success ? [parsed.data] : []
    })
    return {
      profiles: valid,
      currentId:
        typeof currentId === 'string' &&
        valid.some(({ id }) => id === currentId)
          ? currentId
          : null
    }
  })
