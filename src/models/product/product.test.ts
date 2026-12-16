import { describe, expect, test } from 'vitest'

import {
  getPhotoFileName,
  getProductChanges,
  getSignText,
  isSafeCode,
  isSameCodeSet,
  isValidCode,
  normalizeCodes,
  toStoredSignText
} from './product'

describe('isValidCode', () => {
  test.each(['7891000100103', '2001', '1', '17891000100100'])(
    'accepts %s',
    (code) => {
      expect(isValidCode(code)).toBe(true)
    }
  )

  test.each(['', 'PIC-01', '7.5', '123456789012345', '../1234', 'pão'])(
    'rejects %s',
    (code) => {
      expect(isValidCode(code)).toBe(false)
    }
  )
})

describe('isSafeCode', () => {
  test.each(['7891000100103', 'PIC-01', 'cod_7.5'])(
    'reads %s, saved before codes were digits only',
    (code) => {
      expect(isSafeCode(code)).toBe(true)
    }
  )

  test.each(['', '../1234', 'a/b', String.raw`a\b`, 'pão'])(
    'rejects %s',
    (code) => {
      expect(isSafeCode(code)).toBe(false)
    }
  )
})

describe('getProductChanges', () => {
  const current = {
    description: 'Arroz agulhinha Camil',
    unit: '5 kg',
    voiceText: null,
    signName: null,
    signBrand: null,
    signUnit: null
  }

  test('finds no change in the same details', () => {
    expect(getProductChanges(current, { ...current })).toEqual([])
  })

  test('lists each changed field with its old and new value', () => {
    expect(
      getProductChanges(current, {
        description: 'Arroz agulhinha tipo 1 Camil',
        unit: '5 kg',
        voiceText: 'Arroz agulhinha Camil',
        signName: 'Arroz agulhinha',
        signBrand: null,
        signUnit: null
      })
    ).toEqual([
      {
        field: 'description',
        from: 'Arroz agulhinha Camil',
        to: 'Arroz agulhinha tipo 1 Camil'
      },
      { field: 'voiceText', from: null, to: 'Arroz agulhinha Camil' },
      { field: 'signName', from: null, to: 'Arroz agulhinha' }
    ])
  })
})

describe('getSignText', () => {
  const product = {
    description: 'Papel higiênico Neve folha dupla',
    unit: '4/30m',
    signName: null,
    signBrand: null,
    signUnit: null
  }

  test('follows the description and unit without a sign text', () => {
    expect(getSignText(product)).toEqual({
      name: 'Papel higiênico Neve folha dupla',
      brand: null,
      unit: '4/30m'
    })
  })

  test('takes the sign texts when set', () => {
    expect(
      getSignText({
        ...product,
        signName: 'Papel higiênico folha dupla',
        signBrand: 'Neve',
        signUnit: '4 rolos de 30m'
      })
    ).toEqual({
      name: 'Papel higiênico folha dupla',
      brand: 'Neve',
      unit: '4 rolos de 30m'
    })
  })
})

describe('toStoredSignText', () => {
  test('stores a sign text equal to the description or unit as null', () => {
    expect(
      toStoredSignText({
        description: 'Presunto',
        unit: 'Kg',
        signName: 'Presunto',
        signBrand: 'Sadia',
        signUnit: 'Kg'
      })
    ).toEqual({
      description: 'Presunto',
      unit: 'Kg',
      signName: null,
      signBrand: 'Sadia',
      signUnit: null
    })
  })

  test('keeps a sign text of its own', () => {
    const product = {
      description: 'Papel higiênico Neve folha dupla',
      unit: '4/30m',
      signName: 'Papel higiênico folha dupla',
      signBrand: 'Neve',
      signUnit: '4 rolos de 30m'
    }

    expect(toStoredSignText(product)).toEqual(product)
  })
})

describe('normalizeCodes', () => {
  test('drops blanks and repeats and sorts the codes', () => {
    expect(normalizeCodes([' 2002', '', '2001', '20 01'])).toEqual([
      '2001',
      '2002'
    ])
  })
})

describe('isSameCodeSet', () => {
  test('compares the codes in any order', () => {
    expect(isSameCodeSet(['2002', '2001'], ['2001', ' 2002'])).toBe(true)
  })

  test('tells a product from a group that also has its code', () => {
    expect(isSameCodeSet(['2001'], ['2001', '2002'])).toBe(false)
    expect(isSameCodeSet(['2001', '2002'], ['2001', '2003'])).toBe(false)
  })
})

describe('getPhotoFileName', () => {
  const id = '0b6f3c1e-5d2a-4f8b-9c1d-2e3f4a5b6c7d'

  test('names the photo of a single code product after its code', () => {
    expect(getPhotoFileName({ id, codes: ['2001'] })).toBe('2001.png')
  })

  test('names the photo of a group after its id', () => {
    expect(getPhotoFileName({ id, codes: ['2001', '2002'] })).toBe(`${id}.png`)
  })
})
