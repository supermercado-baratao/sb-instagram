// Advance widths (em) measured from Archivo Black and Arimo Bold, the sign fonts
// (`blocks/sign/fonts.ts`), so the fit runs without a browser and the PDF matches the preview
const heavyAdvances: Record<string, number> = {
  A: 0.78,
  B: 0.78,
  C: 0.78,
  D: 0.78,
  E: 0.72,
  F: 0.67,
  G: 0.83,
  H: 0.83,
  I: 0.39,
  J: 0.67,
  K: 0.83,
  L: 0.67,
  M: 0.94,
  N: 0.83,
  O: 0.83,
  P: 0.72,
  Q: 0.83,
  R: 0.78,
  S: 0.72,
  T: 0.72,
  U: 0.83,
  V: 0.78,
  W: 1,
  X: 0.78,
  Y: 0.78,
  Z: 0.72,
  ' ': 0.33,
  '.': 0.33,
  ',': 0.33,
  '-': 0.33,
  '/': 0.28,
  '%': 1,
  '&': 0.89,
  '(': 0.39,
  ')': 0.39,
  '+': 0.66,
  $: 0.67,
  f: 0.39,
  i: 0.33,
  j: 0.33,
  l: 0.33,
  m: 1,
  r: 0.44,
  s: 0.61,
  t: 0.44,
  v: 0.61,
  w: 0.94,
  y: 0.61,
  z: 0.56
}

const boldAdvances: Record<string, number> = {
  A: 0.72,
  B: 0.72,
  C: 0.72,
  D: 0.72,
  E: 0.67,
  F: 0.61,
  G: 0.78,
  H: 0.72,
  I: 0.28,
  J: 0.56,
  K: 0.72,
  L: 0.61,
  M: 0.83,
  N: 0.72,
  O: 0.78,
  P: 0.67,
  Q: 0.78,
  R: 0.72,
  S: 0.67,
  T: 0.61,
  U: 0.72,
  V: 0.67,
  W: 0.94,
  X: 0.67,
  Y: 0.67,
  Z: 0.61,
  ' ': 0.28,
  '.': 0.28,
  ',': 0.28,
  '-': 0.33,
  '/': 0.28,
  '%': 0.89,
  '&': 0.72,
  '(': 0.33,
  ')': 0.33,
  '+': 0.58,
  b: 0.61,
  d: 0.61,
  f: 0.33,
  g: 0.61,
  h: 0.61,
  i: 0.28,
  j: 0.28,
  l: 0.28,
  m: 0.89,
  n: 0.61,
  o: 0.61,
  p: 0.61,
  q: 0.61,
  r: 0.39,
  t: 0.33,
  u: 0.61,
  w: 0.78,
  z: 0.5
}

// The ink and widths of a font, in em, read from its glyphs (`font/metrics.ts`) for a font the
// store uploads (#172). A character without an entry takes the fallback
export type SignFontMetrics = {
  advances: Record<string, number>
  fallbackAdvance: number
  // How far a glyph's ink goes above and below the baseline
  ascents: Record<string, number>
  descents: Record<string, number>
  fallbackAscent: number
}

// The characters a sign's text is measured by: what `toSignCase` leaves, the accents of
// Portuguese, the lowercase of a unit ("700g") and the price
export const SIGN_CHARACTERS = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'0123456789',
  ...'ÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç',
  ...' .,-/%&()+$:;!?*#@\'"'
]

// How far the ink of a glyph goes above and below the baseline (em), the same in both default fonts
const INK = {
  accentedCapital: 0.9,
  ascender: 0.74,
  capital: 0.7,
  xHeight: 0.54,
  descender: 0.21
}

const getCharAscent = (char: string) => {
  if (/[ÁÀÂÃÉÊÍÓÔÕÚÜ]/.test(char)) return INK.accentedCapital
  if (/[bdfhiklt$/()áàâãéêíóôõúü]/.test(char)) return INK.ascender
  if (/[a-z]/.test(char)) return INK.xHeight
  if (/[,.]/.test(char)) return 0.2
  if (char === '-') return 0.36
  if (char === ' ') return 0
  return INK.capital
}

const getCharDescent = (char: string) =>
  /[gjpqyçÇQ(),]/.test(char) ? INK.descender : 0

const toTable = (measure: (char: string) => number) =>
  Object.fromEntries(SIGN_CHARACTERS.map((char) => [char, measure(char)]))

const defaultInk = {
  ascents: toTable(getCharAscent),
  descents: toTable(getCharDescent),
  fallbackAscent: INK.capital
}

// The fonts a sign uses without a profile (`blocks/sign/fonts.ts`): Archivo Black for the text
// and the price, Arimo Bold for a promotion's name
export const defaultSignFonts = {
  heavy: { advances: heavyAdvances, fallbackAdvance: 0.67, ...defaultInk },
  bold: { advances: boldAdvances, fallbackAdvance: 0.56, ...defaultInk }
} satisfies Record<string, SignFontMetrics>

export const getTextInk = (text: string, font: SignFontMetrics) => {
  let ascent = 0
  let descent = 0
  for (const char of text) {
    ascent = Math.max(ascent, font.ascents[char] ?? font.fallbackAscent)
    descent = Math.max(descent, font.descents[char] ?? 0)
  }
  return { ascent, descent }
}

export const getTextWidth = (text: string, font: SignFontMetrics) => {
  let width = 0
  for (const char of text.normalize('NFD')) {
    if (!/\p{Mn}/u.test(char)) {
      width += font.advances[char] ?? font.fallbackAdvance
    }
  }
  return width
}

export type FitLimits = {
  maxStretch: number
  minSqueeze: number
}

// How far a line may be stretched or squeezed from its natural width. The store's signs fill
// every frame, stretching a short brand across the sign ("OMO") and squeezing a long description
// or the price of a portrait sign to a quarter. The unit goes on two lines instead, once it
// would be squeezed past half (`isShrunk`)
export const TEXT_FIT: FitLimits = { maxStretch: 3, minSqueeze: 0.25 }
export const UNIT_FIT: FitLimits = { maxStretch: 3, minSqueeze: 0.55 }

export type FittedLine = {
  fontSize: number
  textLength: number
  // From the top of the box
  baseline: number
}

type Size = { width: number; height: number }

const getInkFontSize = (
  text: string,
  font: SignFontMetrics,
  height: number
) => {
  const { ascent, descent } = getTextInk(text, font)
  return height / (ascent + descent)
}

// Fits a line's ink to its box, accents and descenders included, like the text frames of the
// store's LibreOffice templates: it fills the height and the width, stretched or squeezed
// within the limits, and a line that would be squeezed further gets a smaller font
export const fitLine = (
  text: string,
  font: SignFontMetrics,
  box: Size,
  { maxStretch, minSqueeze }: FitLimits = TEXT_FIT
): FittedLine => {
  const { ascent, descent } = getTextInk(text, font)
  const naturalWidth = getTextWidth(text, font)
  if (naturalWidth === 0 || ascent + descent === 0) {
    return { fontSize: 0, textLength: 0, baseline: 0 }
  }

  let fontSize = getInkFontSize(text, font, box.height)
  let textLength = box.width
  const ratio = box.width / (naturalWidth * fontSize)
  if (ratio > maxStretch) textLength = naturalWidth * fontSize * maxStretch
  if (ratio < minSqueeze) fontSize = (fontSize * ratio) / minSqueeze

  const top = (box.height - (ascent + descent) * fontSize) / 2
  return { fontSize, textLength, baseline: top + ascent * fontSize }
}

export const isShrunk = (
  text: string,
  font: SignFontMetrics,
  box: Size,
  limits?: FitLimits
) =>
  fitLine(text, font, box, limits).fontSize <
  getInkFontSize(text, font, box.height)

// Splits at the space that leaves the two halves closest in width, as a long unit
// ("24 rolos de 30m") goes on two lines under the cents
export const splitInTwoLines = (text: string, font: SignFontMetrics) => {
  const words = text.split(' ')
  if (words.length < 2) return [text]
  const total = getTextWidth(text, font)
  let best = { difference: Infinity, lines: [text] }
  for (let index = 1; index < words.length; index++) {
    const first = words.slice(0, index).join(' ')
    const second = words.slice(index).join(' ')
    const difference = Math.abs(total - 2 * getTextWidth(first, font))
    if (difference < best.difference) {
      best = { difference, lines: [first, second] }
    }
  }
  return best.lines
}
