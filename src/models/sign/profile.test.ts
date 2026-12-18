import { describe, expect, test } from 'vitest'

import type { StoreFont } from '@/models/font/font'

import { defaultSignFonts } from './fit-line'
import { getSignFaces, listSignProfileOptions } from './profile'

const cooper: StoreFont = {
  id: '0b9b5c1e-7a52-4f3e-9d6b-0d5f3c2a1b10',
  name: 'Cooper Black',
  fileName: '0b9b5c1e-7a52-4f3e-9d6b-0d5f3c2a1b10.ttf',
  metrics: {
    advances: { A: 0.8 },
    fallbackAdvance: 0.8,
    ascents: { A: 0.75 },
    descents: {},
    fallbackAscent: 0.75
  }
}

describe('getSignFaces', () => {
  test('draws the regular and the promotion’s text with the profile’s text font', () => {
    const faces = getSignFaces(
      { name: 'Ana', textFontId: cooper.id, numberFontId: null },
      [cooper]
    )

    expect(faces.text.font?.id).toBe(cooper.id)
    expect(faces.promotionText.metrics).toBe(cooper.metrics)
    expect(faces.numbers).toEqual({
      font: undefined,
      fallback: 'heavy',
      metrics: defaultSignFonts.heavy
    })
  })

  test('falls back to the default fonts without a profile or for a font removed since', () => {
    const removed = getSignFaces(
      { name: 'Ana', textFontId: cooper.id, numberFontId: cooper.id },
      []
    )

    expect(removed).toEqual(getSignFaces(null, [cooper]))
    expect(removed.text.metrics).toBe(defaultSignFonts.heavy)
    expect(removed.promotionText.metrics).toBe(defaultSignFonts.bold)
  })
})

describe('listSignProfileOptions', () => {
  const ana = { name: 'Ana', textFontId: null, numberFontId: null }
  const bia = { name: 'Bia', textFontId: cooper.id, numberFontId: null }

  test('joins the browser’s and the signs’ profiles, each once', () => {
    const saved = [{ ...bia, id: 'local' }]

    expect(
      listSignProfileOptions(
        saved,
        [{ profile: ana }, { profile: null }, { profile: bia }],
        [cooper]
      )
    ).toEqual([
      { profile: ana, label: 'Ana' },
      { profile: bia, label: 'Bia' }
    ])
  })

  test('tells apart two profiles of the same name by their fonts', () => {
    const saved = [{ ...ana, textFontId: cooper.id, id: 'local' }]

    expect(
      listSignProfileOptions(saved, [{ profile: ana }], [cooper]).map(
        ({ label }) => label
      )
    ).toEqual(['Ana (Cooper Black, padrão)', 'Ana (padrão, padrão)'])
  })
})
