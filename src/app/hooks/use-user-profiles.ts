'use client'

import { useSyncExternalStore } from 'react'

import type {
  UserProfile,
  UserProfileDraft,
  UserProfiles
} from '@/models/profile/profile'
import { userProfilesSchema } from '@/models/profile/schema'

// Named before profiles held more than the signs' fonts; renaming it would lose the saved ones
const STORAGE_KEY = 'sb-instagram:sign-profiles'

const EMPTY: UserProfiles = { profiles: [], currentId: null }

const listeners = new Set<() => void>()

// The snapshot must keep its identity while the stored text doesn't change
const cache: { current?: { raw: string | null; value: UserProfiles } } = {}

const readRaw = () => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

const getSnapshot = (): UserProfiles => {
  const raw = readRaw()
  if (cache.current?.raw === raw) return cache.current.value
  let value = EMPTY
  try {
    const parsed = userProfilesSchema.safeParse(JSON.parse(raw ?? 'null'))
    if (parsed.success) value = parsed.data
  } catch {
    // Anything else in the key reads as no profile
  }
  cache.current = { raw, value }
  return value
}

const getServerSnapshot = () => EMPTY

const notify = () => {
  for (const listener of listeners) listener()
}

// Another tab of the same browser changing the profiles updates this one
const onStorage = (event: StorageEvent) => {
  if (event.key === STORAGE_KEY || event.key === null) notify()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  if (listeners.size === 1) addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) removeEventListener('storage', onStorage)
  }
}

// crypto.randomUUID needs a secure context, which an instance opened by its network address over
// http:// isn't; getRandomValues works there
const createProfileId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('')

const write = (value: UserProfiles) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    return false
  }
  notify()
  return true
}

// The profiles live in this browser only (#172), so each sign keeps a copy of its maker's
export const useUserProfiles = () => {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  return {
    ...state,
    current: state.profiles.find(({ id }) => id === state.currentId),
    select: (currentId: string | null) =>
      write({ ...getSnapshot(), currentId }),
    // A new profile becomes the current one, since whoever creates it is the one adding signs
    create: (profile: UserProfileDraft) => {
      const id = createProfileId()
      const { profiles } = getSnapshot()
      return write({
        profiles: [...profiles, { ...profile, id }],
        currentId: id
      })
    },
    update: (profile: UserProfile) => {
      const current = getSnapshot()
      return write({
        ...current,
        profiles: current.profiles.map((saved) =>
          saved.id === profile.id ? profile : saved
        )
      })
    },
    remove: (id: string) => {
      const current = getSnapshot()
      return write({
        profiles: current.profiles.filter((profile) => profile.id !== id),
        currentId: current.currentId === id ? null : current.currentId
      })
    }
  }
}
