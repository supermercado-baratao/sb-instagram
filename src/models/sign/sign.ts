export const signStyles = [
  { id: 'regular', name: 'Comum' },
  { id: 'promotion', name: 'Promoção' }
] as const

export type SignStyle = (typeof signStyles)[number]['id']

export const signBanners = ['PROMOÇÃO', 'OFERTA'] as const

export type SignBanner = (typeof signBanners)[number]

// The style and, for a promotion, what its banner says, which a store picks as one choice (#180)
export const signKinds = [
  { id: 'regular', name: 'Comum' },
  { id: 'PROMOÇÃO', name: 'Promoção' },
  { id: 'OFERTA', name: 'Oferta' }
] as const satisfies readonly { id: 'regular' | SignBanner; name: string }[]

export type SignKind = (typeof signKinds)[number]['id']

type SignLook = { style: SignStyle; banner: SignBanner }

export const getSignKind = ({ style, banner }: SignLook): SignKind =>
  style === 'regular' ? 'regular' : banner

// A regular sign keeps its banner, for when it turns into a promotion
export const getSignKindChanges = (kind: SignKind): Partial<SignLook> =>
  kind === 'regular'
    ? { style: 'regular' }
    : { style: 'promotion', banner: kind }

export const toSignCase = (text: string | null) =>
  (text ?? '').trim().replaceAll(/\s+/g, ' ').toLocaleUpperCase('pt-BR')

// The colors of the store's printed signs, which each template may change (#192). The SVG is also
// printed by the renderer, so the values are copied from Tailwind's palette: green-600,
// neutral-700 and neutral-400
export const signColors = {
  green: '#00a63e',
  dark: '#404040',
  white: '#ffffff',
  cutLine: '#a1a1a1'
}
