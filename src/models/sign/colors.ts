import {
  getContrastRatio,
  LARGE_TEXT_MIN_CONTRAST
} from '@/models/poster/contrast'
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

// The parts that would be hard to read: text on the white paper, and the banner's text on it
export const getLowContrastRoles = (colors: SignColors): SignColorRole[] =>
  signColorRoles.flatMap(({ id, paper }) => {
    if (id === 'banner') return []
    const background = paper ? signColors.white : colors.banner
    const ratio = getContrastRatio(colors[id], background)
    return ratio !== undefined && ratio < LARGE_TEXT_MIN_CONTRAST ? [id] : []
  })
