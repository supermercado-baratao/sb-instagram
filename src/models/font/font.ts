import { SIGN_CHARACTERS, type SignFontMetrics } from '@/models/sign/fit-line'

export const FONT_MAX_MEGABYTES = 10

// A font the store uploaded (#172), as the client and the sign take it
export type StoreFont = {
  id: string
  name: string
  fileName: string
  metrics: SignFontMetrics
}

export const fontFormats = [
  { extension: '.ttf', format: 'truetype', contentType: 'font/ttf' },
  { extension: '.otf', format: 'opentype', contentType: 'font/otf' },
  { extension: '.woff', format: 'woff', contentType: 'font/woff' },
  { extension: '.woff2', format: 'woff2', contentType: 'font/woff2' }
] as const

export const FONT_ACCEPT = fontFormats
  .map(({ extension }) => extension)
  .join(',')

export const getFontFormat = (fileName: string) => {
  const lower = fileName.toLowerCase()
  return fontFormats.find(({ extension }) => lower.endsWith(extension))
}

// A sign is written in capitals, and its price in digits, so a font without them can't draw one
const REQUIRED_CHARACTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']

type FontGlyph = { advance: number; minY: number; maxY: number }

type FontGlyphs = {
  unitsPerEm: number
  getGlyph: (char: string) => FontGlyph | undefined
}

const round = (value: number) => Math.round(value * 1000) / 1000

// An empty glyph (a space) may report an infinite box
const toInk = (value: number) =>
  Number.isFinite(value) ? Math.max(0, value) : 0

// Reads, in em, what fitLine needs from each glyph a sign may hold. A character the font lacks is
// left out, so it takes the fallback; only the capitals and digits are required
export const measureFont = ({
  unitsPerEm,
  getGlyph
}: FontGlyphs):
  | { status: 'measured'; metrics: SignFontMetrics }
  | { status: 'missing'; characters: string[] } => {
  const missing = REQUIRED_CHARACTERS.filter((char) => !getGlyph(char))
  if (missing.length > 0) return { status: 'missing', characters: missing }

  const advances: Record<string, number> = {}
  const ascents: Record<string, number> = {}
  const descents: Record<string, number> = {}
  for (const char of SIGN_CHARACTERS) {
    const glyph = getGlyph(char)
    if (!glyph) continue
    advances[char] = round(glyph.advance / unitsPerEm)
    ascents[char] = round(toInk(glyph.maxY) / unitsPerEm)
    descents[char] = round(toInk(-glyph.minY) / unitsPerEm)
  }
  const capitals = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(
    (char) => advances[char] ?? 0
  )
  return {
    status: 'measured',
    metrics: {
      advances,
      fallbackAdvance: round(
        capitals.reduce((total, advance) => total + advance, 0) /
          capitals.length
      ),
      ascents,
      descents,
      fallbackAscent: ascents.H ?? 0
    }
  }
}

// "Regular" says nothing a store needs to tell two fonts apart
export const getFontName = (family: string, style: string) => {
  const name = /^(regular|normal|book)$/i.test(style.trim())
    ? family.trim()
    : `${family.trim()} ${style.trim()}`
  return name.trim()
}

// The CSS family a sign draws an uploaded font with, unique per file
export const getFontFamily = (id: string) => `sign-font-${id}`
