export type SheetOrientation = 'landscape' | 'portrait'

// A4, in mm
const A4 = { width: 297, height: 210 }

export const getSheetSize = (orientation: SheetOrientation) =>
  orientation === 'landscape' ? A4 : { width: A4.height, height: A4.width }

export const sheetOrientations = [
  { id: 'landscape', name: 'Paisagem' },
  { id: 'portrait', name: 'Retrato' }
] as const satisfies readonly { id: SheetOrientation; name: string }[]

// Split the sheet evenly, like the store's LibreOffice templates, or give the sign its measures
// and fit as many as the sheet takes, centered, like the 28 x 5 cm shelf strip (#192)
export const signSizeModes = [
  { id: 'grid', name: 'Dividir a folha' },
  { id: 'measures', name: 'Medidas' }
] as const

export type SignSizeMode = (typeof signSizeModes)[number]['id']

// A box stacks the text over the price; a strip puts the text on the left and the price on the right
export const signLayouts = [
  { id: 'box', name: 'Caixa' },
  { id: 'strip', name: 'Faixa' }
] as const

export type SignLayout = (typeof signLayouts)[number]['id']

// Both the grid and the measures are kept whatever the mode, so switching back loses nothing. An
// id is stored in the signs, so it never changes once given
export type SignSize = {
  id: string
  name: string
  orientation: SheetOrientation
  mode: SignSizeMode
  columns: number
  rows: number
  // In mm
  width: number
  height: number
  // Between the sign's edge and its text, in mm, beyond what most printers can't reach
  padding: number
  layout: SignLayout
}

// A size added in the settings has no id until the server assigns one
export type SignSizeDraft = Omit<SignSize, 'id'> & { id: string | null }

// The sizes of the store's LibreOffice templates, which a new instance starts with and the store
// may change or remove. Their ids are the ones signs were saved with before #192
export const DEFAULT_SIGN_SIZES: SignSize[] = [
  {
    id: 'paisagem-1',
    name: 'Paisagem, 1 por folha',
    orientation: 'landscape',
    mode: 'grid',
    columns: 1,
    rows: 1,
    width: 297,
    height: 210,
    padding: 5,
    layout: 'box'
  },
  {
    id: 'paisagem-4',
    name: 'Paisagem, 4 por folha',
    orientation: 'landscape',
    mode: 'grid',
    columns: 2,
    rows: 2,
    width: 148.5,
    height: 105,
    padding: 5,
    layout: 'box'
  },
  {
    id: 'faixa',
    name: 'Faixa de gôndola, 28 x 5 cm',
    orientation: 'landscape',
    mode: 'measures',
    columns: 1,
    rows: 4,
    width: 280,
    height: 50,
    padding: 2.5,
    layout: 'strip'
  },
  {
    id: 'retrato-1',
    name: 'Retrato, 1 por folha',
    orientation: 'portrait',
    mode: 'grid',
    columns: 1,
    rows: 1,
    width: 210,
    height: 297,
    padding: 5,
    layout: 'box'
  },
  {
    id: 'retrato-2',
    name: 'Retrato, 2 por folha',
    orientation: 'portrait',
    mode: 'grid',
    columns: 1,
    rows: 2,
    width: 210,
    height: 148.5,
    padding: 5,
    layout: 'box'
  }
]

export const SIGN_SIZE_LIMITS = {
  count: 20,
  nameLength: 60,
  gridCells: 8,
  minSide: 20,
  maxPadding: 20,
  // What the text and the price need inside the padding
  minInner: 10
}

// A sign removed since, or a list restored from another instance, prints in the first size
export const getSignSize = <T extends Pick<SignSize, 'id'>>(
  sizes: T[],
  id: string
): T => sizes.find((size) => size.id === id) ?? sizes[0]

// Measures that reach the sheet's edge, such as 148.5 twice, still fit
const EPSILON = 1e-6

const fitCount = (sheet: number, sign: number) =>
  sign > 0 ? Math.floor((sheet + EPSILON) / sign) : 0

// How many signs of the size go across and down a sheet, and each one's measures
export const getSizeGrid = (
  size: Pick<
    SignSize,
    'orientation' | 'mode' | 'columns' | 'rows' | 'width' | 'height'
  >
) => {
  const sheet = getSheetSize(size.orientation)
  if (size.mode === 'grid') {
    return {
      columns: size.columns,
      rows: size.rows,
      width: sheet.width / size.columns,
      height: sheet.height / size.rows
    }
  }
  return {
    columns: fitCount(sheet.width, size.width),
    rows: fitCount(sheet.height, size.height),
    width: size.width,
    height: size.height
  }
}

export const getSignDimensions = (size: SignSize) => {
  const { width, height } = getSizeGrid(size)
  return { width, height }
}

export const getSignsPerSheet = (size: SignSize) => {
  const { columns, rows } = getSizeGrid(size)
  return columns * rows
}

// Where each sign of a sheet goes, in mm from the sheet's top left corner. Signs that leave room
// on the sheet sit in the middle
export const getSheetCells = (size: SignSize) => {
  const sheet = getSheetSize(size.orientation)
  const { columns, rows, width, height } = getSizeGrid(size)
  const left = (sheet.width - width * columns) / 2
  const top = (sheet.height - height * rows) / 2
  return Array.from({ length: columns * rows }, (_, index) => ({
    x: left + (index % columns) * width,
    y: top + Math.floor(index / columns) * height,
    width,
    height
  }))
}

// A sign much wider than tall reads better with the price beside the text, like the shelf strip
const STRIP_RATIO = 3

export const suggestSignLayout = ({
  width,
  height
}: {
  width: number
  height: number
}): SignLayout => (width >= height * STRIP_RATIO ? 'strip' : 'box')

const formatMeasure = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })

// "Placa de 148,5 x 105 mm, 4 por folha"
export const describeSignSize = (size: Parameters<typeof getSizeGrid>[0]) => {
  const { columns, rows, width, height } = getSizeGrid(size)
  const count = columns * rows
  return `Placa de ${formatMeasure(width)} x ${formatMeasure(height)} mm, ${count === 1 ? '1 por folha' : `${count} por folha`}`
}

export type SignSizeField =
  'name' | 'columns' | 'rows' | 'width' | 'height' | 'padding'

export type SignSizeError = {
  index: number
  field: SignSizeField | 'sizes'
  message: string
}

const isWhole = (value: number, min: number, max: number) =>
  Number.isSafeInteger(value) && value >= min && value <= max

export const getSignSizeError = (
  size: SignSizeDraft
): Omit<SignSizeError, 'index'> | undefined => {
  if (size.name.trim() === '') {
    return { field: 'name', message: 'Dê um nome para cada tamanho.' }
  }
  const sheet = getSheetSize(size.orientation)
  const { gridCells, minSide, maxPadding, minInner } = SIGN_SIZE_LIMITS
  if (size.mode === 'grid') {
    if (!isWhole(size.columns, 1, gridCells)) {
      return {
        field: 'columns',
        message: `As colunas vão de 1 a ${gridCells}.`
      }
    }
    if (!isWhole(size.rows, 1, gridCells)) {
      return { field: 'rows', message: `As linhas vão de 1 a ${gridCells}.` }
    }
  } else {
    if (
      !Number.isFinite(size.width) ||
      size.width < minSide ||
      size.width > sheet.width + EPSILON
    ) {
      return {
        field: 'width',
        message: `A largura vai de ${minSide} a ${sheet.width} mm nesta folha.`
      }
    }
    if (
      !Number.isFinite(size.height) ||
      size.height < minSide ||
      size.height > sheet.height + EPSILON
    ) {
      return {
        field: 'height',
        message: `A altura vai de ${minSide} a ${sheet.height} mm nesta folha.`
      }
    }
  }
  const { width, height } = getSizeGrid(size)
  if (
    !Number.isFinite(size.padding) ||
    size.padding < 0 ||
    size.padding > maxPadding
  ) {
    return {
      field: 'padding',
      message: `A margem interna vai de 0 a ${maxPadding} mm.`
    }
  }
  if (Math.min(width, height) - size.padding * 2 < minInner) {
    return {
      field: 'padding',
      message: 'A margem interna não deixa espaço para o texto nessa placa.'
    }
  }
}

const toNameKey = (name: string) => name.trim().toLocaleLowerCase('pt-BR')

export const getSignSizesError = (
  sizes: SignSizeDraft[]
): SignSizeError | undefined => {
  if (sizes.length === 0) {
    return { index: 0, field: 'sizes', message: 'Crie pelo menos um tamanho.' }
  }
  if (sizes.length > SIGN_SIZE_LIMITS.count) {
    return {
      index: 0,
      field: 'sizes',
      message: `Crie no máximo ${SIGN_SIZE_LIMITS.count} tamanhos.`
    }
  }
  const names = new Set<string>()
  for (const [index, size] of sizes.entries()) {
    const error = getSignSizeError(size)
    if (error) return { index, ...error }
    const key = toNameKey(size.name)
    if (names.has(key)) {
      return {
        index,
        field: 'name',
        message: 'Cada tamanho precisa de um nome diferente.'
      }
    }
    names.add(key)
  }
}

const FALLBACK_SIZE_ID = 'tamanho'

const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll(/[^a-z\d]+/g, '-')
    .replaceAll(/^-|-$/g, '')

// Signs keep the size id, so a size keeps its id when it is renamed, and a new one never takes
// an id still in use
export const assignSignSizeIds = (
  sizes: SignSizeDraft[],
  usedIds: Iterable<string> = []
): SignSize[] => {
  const taken = new Set([
    ...usedIds,
    ...sizes.flatMap((size) => (size.id ? [size.id] : []))
  ])
  return sizes.map((size) => {
    if (size.id) return { ...size, id: size.id }
    const base = slugify(size.name) || FALLBACK_SIZE_ID
    let id = base
    for (let suffix = 2; taken.has(id); suffix++) id = `${base}-${suffix}`
    taken.add(id)
    return { ...size, id }
  })
}

const findFreeName = (name: string, sizes: SignSizeDraft[]) => {
  const names = new Set(sizes.map((size) => toNameKey(size.name)))
  if (!names.has(toNameKey(name))) return name
  let suffix = 2
  while (names.has(toNameKey(`${name} ${suffix}`))) suffix++
  return `${name} ${suffix}`
}

export const createSignSizeDraft = (sizes: SignSizeDraft[]): SignSizeDraft => ({
  id: null,
  name: findFreeName('Novo tamanho', sizes),
  orientation: 'landscape',
  mode: 'measures',
  columns: 2,
  rows: 2,
  width: 100,
  height: 60,
  padding: 4,
  layout: 'box'
})

export const duplicateSignSize = (
  size: SignSizeDraft,
  sizes: SignSizeDraft[]
): SignSizeDraft => ({
  ...size,
  id: null,
  name: findFreeName(`${size.name.trim()} (cópia)`, sizes)
})

// Switching to measures starts from what the grid gives, so the sign looks the same until changed
export const getModeChanges = (
  size: SignSizeDraft,
  mode: SignSizeMode
): Partial<SignSizeDraft> => {
  if (mode === size.mode) return {}
  const grid = getSizeGrid(size)
  return mode === 'measures'
    ? { mode, width: grid.width, height: grid.height }
    : { mode, columns: Math.max(1, grid.columns), rows: Math.max(1, grid.rows) }
}
