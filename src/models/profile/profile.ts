import type { SignProfile } from '@/models/sign/profile'
import type { VoicePreference } from '@/models/voice/voice'

// A person's preferences (#73, #172): the name and fonts their signs take a copy of, and the voice
// and model their recordings start with. Kept in the browser that created it
export type UserProfile = SignProfile & VoicePreference & { id: string }

export type UserProfileDraft = Omit<UserProfile, 'id'>

export type UserProfiles = {
  profiles: UserProfile[]
  currentId: string | null
}
