import { describe, expect, test } from 'vitest'

import {
  defaultSignFonts,
  fitLine,
  getTextInk,
  getTextWidth,
  splitInTwoLines,
  TEXT_FIT
} from './fit-line'

const heavy = defaultSignFonts.heavy

describe('getTextInk', () => {
  test('reaches up to an accent and down to a descender', () => {
    const plain = getTextInk('SIDRA', heavy)
    const accented = getTextInk('LÍDER', heavy)
    const descending = getTextInk('700g', heavy)

    expect(accented.ascent).toBeGreaterThan(plain.ascent)
    expect(plain.descent).toBe(0)
    expect(descending.descent).toBeGreaterThan(0)
  })
})

describe('fitLine', () => {
  test('fills the box’s height with the ink and its width with the text', () => {
    const box = { width: 100, height: 10 }
    const { fontSize, textLength, baseline } = fitLine('LÍDER', heavy, box)
    const { ascent, descent } = getTextInk('LÍDER', heavy)

    expect((ascent + descent) * fontSize).toBeCloseTo(box.height)
    expect(baseline).toBeCloseTo(ascent * fontSize)
    expect(textLength).toBe(box.width)
  })

  test('stops stretching a short text and centers it', () => {
    const box = { width: 400, height: 10 }
    const { fontSize, textLength } = fitLine('OI', heavy, box)

    expect(textLength).toBeCloseTo(
      getTextWidth('OI', heavy) * fontSize * TEXT_FIT.maxStretch
    )
    expect(textLength).toBeLessThan(box.width)
  })

  test('lowers a long text instead of squeezing it past the limit', () => {
    const box = { width: 40, height: 10 }
    const text = 'PAPEL HIGIÊNICO FOLHA DUPLA'
    const { fontSize, textLength } = fitLine(text, heavy, box)

    expect(textLength).toBe(box.width)
    expect(textLength / (getTextWidth(text, heavy) * fontSize)).toBeCloseTo(
      TEXT_FIT.minSqueeze
    )
  })

  test('draws nothing for an empty text', () => {
    expect(fitLine('', heavy, { width: 10, height: 10 }).fontSize).toBe(0)
  })
})

test('splitInTwoLines breaks at the space that balances the lines', () => {
  expect(splitInTwoLines('24 rolos de 30m', heavy)).toEqual([
    '24 rolos',
    'de 30m'
  ])
  expect(splitInTwoLines('700g', heavy)).toEqual(['700g'])
})
