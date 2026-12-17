import {
  getSheetCells,
  getSheetSize,
  getSignSize,
  getSignsPerSheet,
  type SheetOrientation,
  type SignSize,
  type SignSizeId,
  signSizes
} from './sign'

type Sheetable = { size: SignSizeId; copies: number }

// In mm from the sheet's top left corner, as the sign takes the sheet: a rotated sign is drawn
// in its own size and turned to fit
export type PlacedSign<T> = {
  sign: T
  x: number
  y: number
  width: number
  height: number
  rotated: boolean
}

export type SignSheetPlan<T> = {
  orientation: SheetOrientation
  signs: PlacedSign<T>[]
}

export type SheetOptions = { combineSizes: boolean }

const chunk = <T>(items: T[], length: number) =>
  Array.from({ length: Math.ceil(items.length / length) }, (_, index) =>
    items.slice(index * length, (index + 1) * length)
  )

const getCopies = <T extends Sheetable>(signs: T[], size: SignSizeId) =>
  signs
    .filter((sign) => sign.size === size)
    .flatMap((sign) => Array.from({ length: sign.copies }, () => sign))

const getSizeSheets = <T>(size: SignSize, copies: T[]) => {
  const cells = getSheetCells(size)
  return chunk(copies, getSignsPerSheet(size)).map(
    (signs): SignSheetPlan<T> => ({
      orientation: size.orientation,
      signs: signs.map((sign, index) => ({
        sign,
        ...cells[index],
        rotated: false
      }))
    })
  )
}

const quarterSize = getSignSize('paisagem-4')
const stripSize = getSignSize('faixa')
const halfSize = getSignSize('retrato-2')

// The quarters' right column (cells 1 and 3) is half a landscape sheet, the A5 a half sign takes
// turned on its side; their bottom row (cells 2 and 3) is the band two strips take
const getHalfAndQuartersSheet = <T>(
  half: T,
  quarters: T[]
): SignSheetPlan<T> => {
  const sheet = getSheetSize('landscape')
  const cells = getSheetCells(quarterSize)
  return {
    orientation: 'landscape',
    signs: [
      {
        sign: half,
        x: 0,
        y: 0,
        width: sheet.width / 2,
        height: sheet.height,
        rotated: true
      },
      ...quarters.map((sign, index) => ({
        sign,
        ...cells[index * 2 + 1],
        rotated: false
      }))
    ]
  }
}

const getStripsAndQuartersSheet = <T>(
  strips: T[],
  quarters: T[]
): SignSheetPlan<T> => {
  const stripCells = getSheetCells(stripSize)
  const quarterCells = getSheetCells(quarterSize)
  return {
    orientation: 'landscape',
    signs: [
      ...strips.map((sign, index) => ({
        sign,
        ...stripCells[index],
        rotated: false
      })),
      ...quarters.map((sign, index) => ({
        sign,
        ...quarterCells[index + 2],
        rotated: false
      }))
    ]
  }
}

// Half a sheet takes one half sign, two strips or two quarters, so a half sign or a pair of
// strips left without its match shares its sheet with the last two quarters (#171). A half sign
// and strips never share one: the strip is 280 mm, and the half sign leaves 210. Each size keeps
// its own sheets in the order of the sizes, as before, with the shared ones at the end
export const getSignSheets = <T extends Sheetable>(
  signs: T[],
  { combineSizes }: SheetOptions
): SignSheetPlan<T>[] => {
  const copies = new Map(signSizes.map(({ id }) => [id, getCopies(signs, id)]))
  if (!combineSizes) {
    return signSizes.flatMap((size) =>
      getSizeSheets(size, copies.get(size.id) ?? [])
    )
  }

  const halves = copies.get(halfSize.id) ?? []
  const stripPairs = chunk(copies.get(stripSize.id) ?? [], 2)
  const quarterPairs = chunk(copies.get(quarterSize.id) ?? [], 2)
  const shared: SignSheetPlan<T>[] = []
  if (halves.length % 2 === 1 && quarterPairs.length > 0) {
    shared.push(
      getHalfAndQuartersSheet(halves.pop() as T, quarterPairs.pop() as T[])
    )
  }
  if (stripPairs.length % 2 === 1 && quarterPairs.length > 0) {
    shared.push(
      getStripsAndQuartersSheet(
        stripPairs.pop() as T[],
        quarterPairs.pop() as T[]
      )
    )
  }
  copies.set(halfSize.id, halves)
  copies.set(stripSize.id, stripPairs.flat())
  copies.set(quarterSize.id, quarterPairs.flat())

  return [
    ...signSizes.flatMap((size) =>
      getSizeSheets(size, copies.get(size.id) ?? [])
    ),
    ...shared
  ]
}
