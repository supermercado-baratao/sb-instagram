// The store's own choice: its ads sound better on v3 than on the newer v4 (#73)
export const DEFAULT_VOICE_MODEL_ID = 'eleven_v3'

export type Voice = { id: string; name: string }

// A null part follows the store's default
export type VoicePreference = { voice: Voice | null; modelId: string | null }

export type VoiceSettings = {
  voice: Voice | null
  modelId: string
  // The key never goes back to the browser, only whether there is one
  hasApiKey: boolean
}

export type VoiceOption = Voice & { previewUrl: string | null }

export type VoiceModelOption = {
  id: string
  name: string
  // Undefined when the service doesn't tell it
  maxCharacters?: number
}

export type VoiceOptions = { voices: VoiceOption[]; models: VoiceModelOption[] }

export const resolveVoicePreference = (
  preference: VoicePreference | undefined,
  settings: Pick<VoiceSettings, 'voice' | 'modelId'>
) => ({
  voice: preference?.voice ?? settings.voice,
  modelId: preference?.modelId ?? settings.modelId
})

// The service counts characters, not UTF-16 units, so an emoji is one
export const countCharacters = (text: string) => [...text].length

export const exceedsModelLimit = (
  text: string,
  model: VoiceModelOption | undefined
) =>
  model?.maxCharacters !== undefined &&
  countCharacters(text) > model.maxCharacters
