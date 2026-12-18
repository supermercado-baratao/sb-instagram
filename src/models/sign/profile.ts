import type { StoreFont } from '@/models/font/font'

import { defaultSignFonts, type SignFontMetrics } from './fit-line'

export const SIGN_PROFILE_NAME_MAX_LENGTH = 40

// Who makes the signs and the fonts they like (#172). Profiles live in the browser that created
// them, so each sign keeps a copy of its maker's, which draws it on any computer
export type SignProfile = {
  name: string
  // null takes the default font
  textFontId: string | null
  numberFontId: string | null
}

export type SavedSignProfile = SignProfile & { id: string }

export type SignProfiles = {
  profiles: SavedSignProfile[]
  currentId: string | null
}

export type DefaultSignFont = keyof typeof defaultSignFonts

// A font of the store, or the default one when there is none or it was removed since
export type SignFace = {
  font: Pick<StoreFont, 'id' | 'metrics'> | undefined
  fallback: DefaultSignFont
  metrics: SignFontMetrics
}

export type SignFaces = {
  // The description, the brand and the banner
  text: SignFace
  // A promotion's description, which the default draws in Arimo Bold
  promotionText: SignFace
  // The price and the unit
  numbers: SignFace
}

const getFace = (
  fonts: StoreFont[],
  fontId: string | null | undefined,
  fallback: DefaultSignFont
): SignFace => {
  const font = fontId ? fonts.find(({ id }) => id === fontId) : undefined
  return {
    font: font && { id: font.id, metrics: font.metrics },
    fallback,
    metrics: font?.metrics ?? defaultSignFonts[fallback]
  }
}

// A font of a single weight, like Cooper Black, draws both the regular and the promotion's text
export const getSignFaces = (
  profile: SignProfile | null,
  fonts: StoreFont[]
): SignFaces => ({
  text: getFace(fonts, profile?.textFontId, 'heavy'),
  promotionText: getFace(fonts, profile?.textFontId, 'bold'),
  numbers: getFace(fonts, profile?.numberFontId, 'heavy')
})

export const DEFAULT_SIGN_FACES = getSignFaces(null, [])

export const toSignProfile = ({
  name,
  textFontId,
  numberFontId
}: SignProfile): SignProfile => ({ name, textFontId, numberFontId })

// Tells profiles apart by what a sign keeps of them, so two browsers' copies of the same one match
export const getSignProfileKey = (profile: SignProfile | null) =>
  profile ? JSON.stringify(toSignProfile(profile)) : ''

export const findCurrentSignProfile = ({ profiles, currentId }: SignProfiles) =>
  profiles.find(({ id }) => id === currentId)

const getFontLabel = (fonts: StoreFont[], fontId: string | null) =>
  fonts.find(({ id }) => id === fontId)?.name ?? 'padrão'

// What the selection bar offers: this browser's profiles and those the list's signs came with,
// each once. A profile edited after some signs took it leaves two of the same name, told apart
// by their fonts
export const listSignProfileOptions = (
  saved: SignProfile[],
  signs: { profile: SignProfile | null }[],
  fonts: StoreFont[]
) => {
  const options = new Map<string, SignProfile>()
  for (const profile of [
    ...saved,
    ...signs.flatMap(({ profile }) => (profile ? [profile] : []))
  ]) {
    const key = getSignProfileKey(profile)
    if (!options.has(key)) options.set(key, toSignProfile(profile))
  }
  const profiles = options.values().toArray()
  return profiles
    .map((profile) => ({
      profile,
      label:
        profiles.filter(({ name }) => name === profile.name).length > 1
          ? `${profile.name} (${getFontLabel(fonts, profile.textFontId)}, ${getFontLabel(fonts, profile.numberFontId)})`
          : profile.name
    }))
    .toSorted((first, second) =>
      first.label.localeCompare(second.label, 'pt-BR')
    )
}

export const getSignProfileName = (profile: SignProfile | null) =>
  profile?.name ?? 'Sem perfil'
