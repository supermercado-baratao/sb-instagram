import { getPageTemplate, type PosterTemplate } from '@/models/poster/poster'

import { signColors } from './sign'

// What each part of a sign is painted with. Each template may change any of them (#192), and
// one left alone follows the template's color or the color of the store's printed signs
export const signColorRoles = [
  { id: 'name', name: 'Descrição', paper: true },
  { id: 'brand', name: 'Marca', paper: true },
  { id: 'banner', name: 'Fundo da faixa', paper: false },
  { id: 'bannerText', name: 'Texto da faixa', paper: false },
  { id: 'promotionName', name: 'Descrição na promoção', paper: true },
  { id: 'price', name: 'Preço', paper: true },
  { id: 'priceDetails', name: 'R$ e unidade', paper: true }
] as const

export type SignColorRole = (typeof signColorRoles)[number]['id']

export type SignColors = Record<SignColorRole, string>

// Only what the store changed, so a later change of the template's colors still reaches the rest
export type SignColorOverrides = Partial<SignColors>

export const getDefaultSignColors = (
  template: Pick<PosterTemplate, 'colors'> | undefined
): SignColors => ({
  name: template?.colors.primary ?? signColors.dark,
  brand: template?.colors.accent ?? signColors.dark,
  banner: template?.colors.accent ?? signColors.dark,
  bannerText: signColors.white,
  promotionName: signColors.dark,
  price: signColors.dark,
  priceDetails: signColors.green
})

export const getSignColors = (
  template: Pick<PosterTemplate, 'colors'> | undefined,
  overrides: SignColorOverrides | undefined
): SignColors => ({ ...getDefaultSignColors(template), ...overrides })

// A removed template falls back to the first, like an offer page's; a brand always keeps one
export const getSignTemplateColors = (
  templates: PosterTemplate[],
  colorsByTemplate: Record<string, SignColorOverrides>,
  templateId: string
): SignColors => {
  const template = getPageTemplate(templates, templateId)
  return getSignColors(
    template,
    template ? colorsByTemplate[template.id] : undefined
  )
}

// An override equal to the default is dropped, so it keeps following the template
export const toSignColorOverrides = (
  colors: SignColors,
  template: Pick<PosterTemplate, 'colors'> | undefined
): SignColorOverrides => {
  const defaults = getDefaultSignColors(template)
  return Object.fromEntries(
    signColorRoles.flatMap(({ id }) =>
      colors[id].toLowerCase() === defaults[id].toLowerCase()
        ? []
        : [[id, colors[id]]]
    )
  )
}

const HEX_COLOR_PATTERN = /^#[\da-f]{6}$/i

const toLinear = (channel: number) => {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const getLuminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    toLinear(Number.parseInt(hex.slice(start, start + 2), 16))
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// WCAG 2's contrast ratio, undefined for a color that isn't a hex code
export const getContrastRatio = (first: string, second: string) => {
  if (!HEX_COLOR_PATTERN.test(first) || !HEX_COLOR_PATTERN.test(second)) return
  const [light, dark] = [getLuminance(first), getLuminance(second)].toSorted(
    (a, b) => b - a
  )
  return (light + 0.05) / (dark + 0.05)
}

// The sign's text is large, so WCAG's 3:1 for large text is enough to read it from the aisle
export const MIN_SIGN_CONTRAST = 3

// The parts that would be hard to read: text on the white paper, and the banner's text on it
export const getLowContrastRoles = (colors: SignColors): SignColorRole[] =>
  signColorRoles.flatMap(({ id, paper }) => {
    if (id === 'banner') return []
    const background = paper ? signColors.white : colors.banner
    const ratio = getContrastRatio(colors[id], background)
    return ratio !== undefined && ratio < MIN_SIGN_CONTRAST ? [id] : []
  })
