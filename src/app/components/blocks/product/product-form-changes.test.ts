import { describe, expect, it } from 'vitest'

import {
  getSavedSignText,
  hasCustomSignText,
  hasProductFormChanges,
  type ProductFormValues
} from './product-form-changes'

const initial: ProductFormValues = {
  description: 'Café Pilão',
  unit: '500 g',
  voiceText: '',
  signName: '',
  signBrand: '',
  signUnit: '',
  codes: ['7896089012453', '123'],
  newPhoto: false
}

describe('hasProductFormChanges', () => {
  it('finds no change in the values the form opened with', () => {
    expect(hasProductFormChanges(initial, { ...initial })).toBe(false)
  })

  it('ignores spaces around the texts', () => {
    expect(
      hasProductFormChanges(initial, {
        ...initial,
        description: ' Café Pilão ',
        unit: '500 g '
      })
    ).toBe(false)
  })

  it('ignores the order and repeats of the codes', () => {
    expect(
      hasProductFormChanges(initial, {
        ...initial,
        codes: ['123', '7896089012453', '123']
      })
    ).toBe(false)
  })

  it.each([
    ['description', { description: 'Café Melitta' }],
    ['unit', { unit: '250 g' }],
    ['voice text', { voiceText: 'café pilão' }],
    ['sign name', { signName: 'Café' }],
    ['sign brand', { signBrand: 'Pilão' }],
    ['sign unit', { signUnit: '500 gramas' }],
    ['codes', { codes: ['7896089012453'] }],
    ['photo', { newPhoto: true }]
  ])('finds a change in the %s', (_, change) => {
    expect(hasProductFormChanges(initial, { ...initial, ...change })).toBe(true)
  })
})

describe('getSavedSignText', () => {
  it('is blank while the field follows the description or unit', () => {
    expect(getSavedSignText(null, 'Café Pilão')).toBe('')
    expect(getSavedSignText(' Café Pilão ', 'Café Pilão')).toBe('')
  })

  it('keeps a text of its own', () => {
    expect(getSavedSignText('Café', 'Café Pilão')).toBe('Café')
  })
})

describe('hasCustomSignText', () => {
  it('is false while every sign text follows the product', () => {
    expect(
      hasCustomSignText({ signName: '', signBrand: ' ', signUnit: '' })
    ).toBe(false)
  })

  it('is true for a brand or a text of its own', () => {
    expect(
      hasCustomSignText({ signName: '', signBrand: 'Pilão', signUnit: '' })
    ).toBe(true)
    expect(
      hasCustomSignText({ signName: '', signBrand: '', signUnit: '4 rolos' })
    ).toBe(true)
  })
})
