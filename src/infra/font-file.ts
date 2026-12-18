import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { create, type Font } from 'fontkit'

import { fontsDirectory } from './fonts-directory'

type FontDirectories = { fonts?: string }

export type FontGlyph = {
  // In font units, like the rest
  advance: number
  minY: number
  maxY: number
}

export type FontFileInfo = {
  family: string
  style: string
  unitsPerEm: number
  getGlyph: (char: string) => FontGlyph | undefined
}

const isFont = (value: unknown): value is Font =>
  typeof value === 'object' && value !== null && 'unitsPerEm' in value

// Throws for a file fontkit can't read; a collection (TTC) holds several fonts, so it is
// refused too, since a sign takes one
export const parseFontFile = (file: Uint8Array): FontFileInfo => {
  const font: unknown = create(file)
  if (!isFont(font)) throw new Error('Font collections are not supported')
  return {
    family: font.familyName ?? '',
    style: font.subfamilyName ?? '',
    unitsPerEm: font.unitsPerEm,
    getGlyph: (char) => {
      const codePoint = char.codePointAt(0)
      if (codePoint === undefined || !font.hasGlyphForCodePoint(codePoint)) {
        return
      }
      const glyph = font.glyphForCodePoint(codePoint)
      return {
        advance: glyph.advanceWidth,
        minY: glyph.bbox.minY,
        maxY: glyph.bbox.maxY
      }
    }
  }
}

// File names come from the font's id, but one read back from the database must still never
// reach a file outside the fonts folder
const getFontPath = (fonts: string, fileName: string) => {
  if (path.basename(fileName) !== fileName || fileName.startsWith('.')) {
    throw new Error(`Invalid font file name: ${fileName}`)
  }
  return path.join(fonts, fileName)
}

export const saveFontFile = async (
  fileName: string,
  file: Uint8Array,
  { fonts = fontsDirectory }: FontDirectories = {}
) => {
  await mkdir(fonts, { recursive: true })
  await writeFile(getFontPath(fonts, fileName), file)
}

export const readFontFile = (
  fileName: string,
  { fonts = fontsDirectory }: FontDirectories = {}
) => readFile(getFontPath(fonts, fileName))

export const deleteFontFile = (
  fileName: string,
  { fonts = fontsDirectory }: FontDirectories = {}
) => rm(getFontPath(fonts, fileName), { force: true })
