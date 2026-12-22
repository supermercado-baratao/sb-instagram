import { getContrastRatio, LARGE_TEXT_MIN_CONTRAST } from './contrast'
import type { PosterTemplate } from './poster'

// What each part of the offer poster and the notice is painted with. A template keeps two
// colors and derives the rest, and may change any part on its own (#107)
export const posterPartGroups = [
  { id: 'highlight', name: 'Fundo, destaque e rodapé' },
  { id: 'brand', name: 'Logo e Instagram' },
  { id: 'card', name: 'Cartão do produto' },
  { id: 'priceTag', name: 'Etiqueta de preço' }
] as const

export type PosterPartGroup = (typeof posterPartGroups)[number]['id']

// `on` names the part a text sits on, which is what its contrast is checked against
export const posterPartRoles = [
  { id: 'background', group: 'highlight', name: 'Fundo do pôster', on: [] },
  {
    id: 'highlight',
    group: 'highlight',
    name: 'Fundo do destaque e do rodapé',
    on: []
  },
  {
    id: 'highlightTitle',
    group: 'highlight',
    name: 'Título do destaque',
    // The notice's title sits on the background
    on: ['highlight', 'background']
  },
  {
    id: 'highlightText',
    group: 'highlight',
    name: 'Texto do destaque e do rodapé',
    on: ['highlight']
  },
  { id: 'brandBox', group: 'brand', name: 'Fundo do logo e do @', on: [] },
  {
    id: 'brandText',
    group: 'brand',
    name: 'Nome, slogan e @',
    on: ['brandBox']
  },
  {
    id: 'noticeBrandText',
    group: 'brand',
    // The notice draws the logo on the background, not on a box of its own
    name: 'Nome e slogan no aviso',
    on: ['background']
  },
  { id: 'card', group: 'card', name: 'Fundo do cartão', on: [] },
  {
    id: 'cardText',
    group: 'card',
    name: 'Texto no cartão',
    on: ['card']
  },
  { id: 'label', group: 'card', name: 'Faixa do nome', on: [] },
  {
    id: 'labelText',
    group: 'card',
    name: 'Nome do produto',
    on: ['label']
  },
  { id: 'priceTag', group: 'priceTag', name: 'Fundo da etiqueta', on: [] },
  { id: 'price', group: 'priceTag', name: 'Preço', on: ['priceTag'] },
  {
    id: 'priceDetails',
    group: 'priceTag',
    name: 'R$ e unidade',
    on: ['priceTag']
  }
] as const satisfies readonly {
  id: string
  group: PosterPartGroup
  name: string
  on: readonly string[]
}[]

export type PosterPartRole = (typeof posterPartRoles)[number]['id']

export type PosterPartColors = Record<PosterPartRole, string>

// Only what the store changed, so a later change of the template's two colors reaches the rest
export type PosterPartColorOverrides = Partial<PosterPartColors>

export const isPosterPartRole = (value: string): value is PosterPartRole =>
  posterPartRoles.some(({ id }) => id === value)

// Tailwind's yellow-400 and white, which the art used before the parts could change
export const POSTER_YELLOW = '#fdc700'
export const POSTER_WHITE = '#ffffff'

// Where the default is a derived shade, the hex is the template color it comes from, which is
// close enough for the form and for the contrast check
export const getDefaultPosterPartColors = ({
  primary,
  accent
}: PosterTemplate['colors']): PosterPartColors => ({
  background: primary,
  highlight: accent,
  highlightTitle: POSTER_YELLOW,
  highlightText: POSTER_WHITE,
  brandBox: POSTER_WHITE,
  brandText: primary,
  noticeBrandText: POSTER_WHITE,
  card: POSTER_WHITE,
  cardText: primary,
  label: primary,
  labelText: POSTER_WHITE,
  priceTag: POSTER_WHITE,
  price: primary,
  priceDetails: accent
})

export const getPosterPartColors = (
  template: Pick<PosterTemplate, 'colors' | 'partColors'>
): PosterPartColors => ({
  ...getDefaultPosterPartColors(template.colors),
  ...template.partColors
})

// An override equal to the default is dropped, so it keeps following the template
export const toPosterPartColorOverrides = (
  colors: PosterPartColors,
  templateColors: PosterTemplate['colors']
): PosterPartColorOverrides => {
  const defaults = getDefaultPosterPartColors(templateColors)
  return Object.fromEntries(
    posterPartRoles.flatMap(({ id }) =>
      colors[id].toLowerCase() === defaults[id].toLowerCase()
        ? []
        : [[id, colors[id].toLowerCase()]]
    )
  )
}

export type LowContrastPart = {
  role: PosterPartRole
  // The parts it is hard to read on
  on: PosterPartRole[]
}

export const getLowContrastParts = (
  colors: PosterPartColors
): LowContrastPart[] =>
  posterPartRoles.flatMap(({ id, on }) => {
    const parts = (on as readonly PosterPartRole[]).filter((background) => {
      const ratio = getContrastRatio(colors[id], colors[background])
      return ratio !== undefined && ratio < LARGE_TEXT_MIN_CONTRAST
    })
    return parts.length > 0 ? [{ role: id, on: parts }] : []
  })

export const getPosterPartName = (role: PosterPartRole) =>
  posterPartRoles.find(({ id }) => id === role)?.name ?? role
