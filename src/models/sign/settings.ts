import type { SignColorOverrides } from './colors'
import { DEFAULT_SIGN_SIZES, type SignSize, type SignSizeDraft } from './size'

// The store's sign sizes and, per brand template, the colors it changed (#192), saved together in
// Configurações → Placas. The colors are kept by template id, so a template removed since only
// leaves colors no sign reads
export type SignSettings = {
  sizes: SignSize[]
  colors: Record<string, SignColorOverrides>
}

export type SignSettingsContent = Omit<SignSettings, 'sizes'> & {
  sizes: SignSizeDraft[]
}

export const DEFAULT_SIGN_SETTINGS: SignSettings = {
  sizes: DEFAULT_SIGN_SIZES,
  colors: {}
}

const sortColors = (colors: Record<string, SignColorOverrides>) =>
  Object.entries(colors)
    .filter(([, overrides]) => Object.keys(overrides).length > 0)
    .map(([id, overrides]) => [
      id,
      Object.entries(overrides).toSorted(([first], [second]) =>
        first.localeCompare(second)
      )
    ])
    .toSorted(([first], [second]) =>
      String(first).localeCompare(String(second))
    )

export const isSameSignSettings = (
  first: SignSettingsContent,
  second: SignSettingsContent
) =>
  JSON.stringify([first.sizes, sortColors(first.colors)]) ===
  JSON.stringify([second.sizes, sortColors(second.colors)])
