import {
  getSheetCells,
  getSheetSize,
  getSignDimensions,
  getSignsPerSheet,
  type SheetOrientation,
  type SignSize
} from './size'

type Sheetable = { size: string; copies: number }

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

const getCopies = <T extends Sheetable>(signs: T[], size: string) =>
  signs
    .filter((sign) => sign.size === size)
    .flatMap((sign) => Array.from({ length: sign.copies }, () => sign))

const getSizeSheets = <T>(size: SignSize, copies: T[]) => {
  const cells = getSheetCells(size)
  return chunk(copies, cells.length).map((signs): SignSheetPlan<T> => ({
    orientation: size.orientation,
    signs: signs.map((sign, index) => ({
      sign,
      ...cells[index],
      rotated: false
    }))
  }))
}

const MEASURE_TOLERANCE = 0.05

// The sizes the combined sheets are drawn for are found by their measures, not their ids, since the
// store may change or remove the sizes it started with (#192). A size whose measures change only
// stops sharing sheets
const findSizeWith = (
  sizes: SignSize[],
  orientation: SheetOrientation,
  width: number,
  height: number,
  perSheet: number
) =>
  sizes.find((size) => {
    const sign = getSignDimensions(size)
    return (
      size.orientation === orientation &&
      Math.abs(sign.width - width) < MEASURE_TOLERANCE &&
      Math.abs(sign.height - height) < MEASURE_TOLERANCE &&
      getSignsPerSheet(size) === perSheet
    )
  })

const findCombinedSizes = (sizes: SignSize[]) => ({
  quarter: findSizeWith(sizes, 'landscape', 148.5, 105, 4),
  strip: findSizeWith(sizes, 'landscape', 280, 50, 4),
  half: findSizeWith(sizes, 'portrait', 210, 148.5, 2)
})

// The quarters' right column (cells 1 and 3) is half a landscape sheet, the A5 a half sign takes
// turned on its side; their bottom row (cells 2 and 3) is the band two strips take
const getHalfAndQuartersSheet = <T>(
  half: T,
  quarters: T[],
  quarterSize: SignSize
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
  quarters: T[],
  stripSize: SignSize,
  quarterSize: SignSize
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
  sizes: SignSize[],
  { combineSizes }: SheetOptions
): SignSheetPlan<T>[] => {
  const copies = new Map(sizes.map(({ id }) => [id, getCopies(signs, id)]))
  const { quarter, strip, half } = findCombinedSizes(sizes)
  if (!combineSizes || !quarter) {
    return sizes.flatMap((size) =>
      getSizeSheets(size, copies.get(size.id) ?? [])
    )
  }

  const quarterPairs = chunk(copies.get(quarter.id) ?? [], 2)
  const shared: SignSheetPlan<T>[] = []
  if (half) {
    const halves = copies.get(half.id) ?? []
    if (halves.length % 2 === 1 && quarterPairs.length > 0) {
      shared.push(
        getHalfAndQuartersSheet(
          halves.pop() as T,
          quarterPairs.pop() as T[],
          quarter
        )
      )
    }
    copies.set(half.id, halves)
  }
  if (strip) {
    const stripPairs = chunk(copies.get(strip.id) ?? [], 2)
    if (stripPairs.length % 2 === 1 && quarterPairs.length > 0) {
      shared.push(
        getStripsAndQuartersSheet(
          stripPairs.pop() as T[],
          quarterPairs.pop() as T[],
          strip,
          quarter
        )
      )
    }
    copies.set(strip.id, stripPairs.flat())
  }
  copies.set(quarter.id, quarterPairs.flat())

  return [
    ...sizes.flatMap((size) => getSizeSheets(size, copies.get(size.id) ?? [])),
    ...shared
  ]
}
