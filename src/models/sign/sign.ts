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

export type SheetOrientation = 'landscape' | 'portrait'

// A4, in mm
const A4 = { width: 297, height: 210 }

export const getSheetSize = (orientation: SheetOrientation) =>
  orientation === 'landscape' ? A4 : { width: A4.height, height: A4.width }

// The sizes of the store's LibreOffice templates, which split the sheet evenly and keep the
// text 5 mm inside each sign, beyond what most printers can't reach. An id is stored, so
// never rename one
export const signSizes = [
  {
    id: 'paisagem-1',
    name: 'Paisagem, 1 por folha',
    orientation: 'landscape',
    columns: 1,
    rows: 1,
    layout: 'box',
    padding: 5
  },
  {
    id: 'paisagem-4',
    name: 'Paisagem, 4 por folha',
    orientation: 'landscape',
    columns: 2,
    rows: 2,
    layout: 'box',
    padding: 5
  },
  {
    id: 'faixa',
    name: 'Faixa de gôndola, 28 x 5 cm',
    orientation: 'landscape',
    columns: 1,
    rows: 4,
    layout: 'strip',
    padding: 2.5,
    signSize: { width: 280, height: 50 }
  },
  {
    id: 'retrato-1',
    name: 'Retrato, 1 por folha',
    orientation: 'portrait',
    columns: 1,
    rows: 1,
    layout: 'box',
    padding: 5
  },
  {
    id: 'retrato-2',
    name: 'Retrato, 2 por folha',
    orientation: 'portrait',
    columns: 1,
    rows: 2,
    layout: 'box',
    padding: 5
  }
] as const satisfies readonly {
  id: string
  name: string
  orientation: SheetOrientation
  columns: number
  rows: number
  layout: 'box' | 'strip'
  padding: number
  signSize?: { width: number; height: number }
}[]

export type SignSizeId = (typeof signSizes)[number]['id']
export type SignSize = (typeof signSizes)[number]

export const isSignSizeId = (value: unknown): value is SignSizeId =>
  signSizes.some(({ id }) => id === value)

export const getSignSize = (id: SignSizeId): SignSize =>
  signSizes.find((size) => size.id === id) ?? signSizes[0]

export const getSignsPerSheet = ({ columns, rows }: SignSize) => columns * rows

export const getSignDimensions = (size: SignSize) => {
  if ('signSize' in size) return size.signSize
  const sheet = getSheetSize(size.orientation)
  return {
    width: sheet.width / size.columns,
    height: sheet.height / size.rows
  }
}

// Where each sign of a sheet goes, in mm from the sheet's top left corner. A sign with a fixed
// size, narrower than the sheet, sits in the middle
export const getSheetCells = (size: SignSize) => {
  const sheet = getSheetSize(size.orientation)
  const sign = getSignDimensions(size)
  const left = (sheet.width - sign.width * size.columns) / 2
  const top = (sheet.height - sign.height * size.rows) / 2
  return Array.from({ length: getSignsPerSheet(size) }, (_, index) => ({
    x: left + (index % size.columns) * sign.width,
    y: top + Math.floor(index / size.columns) * sign.height,
    ...sign
  }))
}

export const toSignCase = (text: string | null) =>
  (text ?? '').trim().replaceAll(/\s+/g, ' ').toLocaleUpperCase('pt-BR')

// Fixed whatever the brand, like the store's printed signs. The SVG is also printed by the
// renderer, so the values are copied from Tailwind's palette: green-600, neutral-700 and
// neutral-400
export const signColors = {
  green: '#00a63e',
  dark: '#404040',
  white: '#ffffff',
  cutLine: '#a1a1a1'
}
