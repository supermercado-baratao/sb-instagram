import { describe, expect, test } from 'vitest'

import { getSignSheets, type SignSheetPlan } from './sheets'
import { DEFAULT_SIGN_SIZES, type SignSize } from './size'

type TestSign = { id: string; size: string; copies: number }

const sign = (id: string, size: string, copies = 1): TestSign => ({
  id,
  size,
  copies
})

const describeSheets = (sheets: SignSheetPlan<TestSign>[]) =>
  sheets.map(({ orientation, signs }) => [
    orientation,
    signs.map(({ sign, rotated }) => `${sign.id}${rotated ? '↻' : ''}`).join('')
  ])

const combined = { combineSizes: true }

const plan = (
  signs: TestSign[],
  options = combined,
  sizes = DEFAULT_SIGN_SIZES
) => getSignSheets(signs, sizes, options)

describe('getSignSheets', () => {
  test('gives each size its own sheets, in the order of the sizes, when not combining', () => {
    const sheets = plan(
      [
        sign('a', 'paisagem-4', 3),
        sign('b', 'faixa', 5),
        sign('c', 'paisagem-4', 2),
        sign('d', 'retrato-2')
      ],
      { combineSizes: false }
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'aaac'],
      ['landscape', 'c'],
      ['landscape', 'bbbb'],
      ['landscape', 'b'],
      ['portrait', 'd']
    ])
  })

  test('turns a half sign left alone to share its sheet with the last two quarters', () => {
    const sheets = plan(
      [
        sign('a', 'retrato-2', 3),
        sign('q', 'paisagem-4', 3),
        sign('r', 'paisagem-4', 3)
      ],
      combined
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'qqqr'],
      ['portrait', 'aa'],
      ['landscape', 'a↻rr']
    ])
    expect(
      sheets[2].signs.map(({ x, y, width, height }) => [x, y, width, height])
    ).toEqual([
      [0, 0, 148.5, 210],
      [148.5, 0, 148.5, 105],
      [148.5, 105, 148.5, 105]
    ])
  })

  test('puts a pair of strips left alone above two quarters, where two strips would go', () => {
    const sheets = plan(
      [sign('s', 'faixa', 6), sign('q', 'paisagem-4', 1)],
      combined
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'ssss'],
      ['landscape', 'ssq']
    ])
    expect(sheets[1].signs.map(({ x, y }) => [x, y])).toEqual([
      [8.5, 5],
      [8.5, 55],
      [0, 105]
    ])
  })

  test('fills both a half sign and a pair of strips when the quarters reach', () => {
    const sheets = plan(
      [
        sign('h', 'retrato-2'),
        sign('s', 'faixa', 2),
        sign('q', 'paisagem-4', 4)
      ],
      combined
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'h↻qq'],
      ['landscape', 'ssqq']
    ])
  })

  test('never puts a half sign with strips', () => {
    const sheets = plan([sign('h', 'retrato-2'), sign('s', 'faixa')], combined)

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 's'],
      ['portrait', 'h']
    ])
  })

  test('keeps a full sheet sign alone', () => {
    const sheets = plan(
      [
        sign('a', 'paisagem-1'),
        sign('b', 'retrato-1'),
        sign('q', 'paisagem-4')
      ],
      combined
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'a'],
      ['landscape', 'q'],
      ['portrait', 'b']
    ])
  })

  test('has no sheet for an empty list', () => {
    expect(plan([], combined)).toEqual([])
  })
})

describe('getSignSheets with the store’s own sizes', () => {
  const custom: SignSize = {
    id: 'gondola',
    name: 'Gôndola, 10 x 3 cm',
    orientation: 'landscape',
    mode: 'measures',
    columns: 1,
    rows: 1,
    width: 100,
    height: 30,
    padding: 2,
    layout: 'strip'
  }

  test('follows the order of the store’s sizes and fits as many of the measures as the sheet takes', () => {
    const sheets = plan(
      [sign('a', 'paisagem-4'), sign('g', 'gondola', 22)],
      { combineSizes: false },
      [custom, ...DEFAULT_SIGN_SIZES]
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'g'.repeat(14)],
      ['landscape', 'g'.repeat(8)],
      ['landscape', 'a']
    ])
  })

  test('combines a renamed quarter and half by their measures, not their ids', () => {
    const sizes = DEFAULT_SIGN_SIZES.map((size) =>
      size.id === 'paisagem-4' || size.id === 'retrato-2'
        ? { ...size, id: `${size.id}-novo` }
        : size
    )

    const sheets = plan(
      [sign('h', 'retrato-2-novo'), sign('q', 'paisagem-4-novo', 2)],
      combined,
      sizes
    )

    expect(describeSheets(sheets)).toEqual([['landscape', 'h↻qq']])
  })

  test('stops combining a size whose measures changed', () => {
    const sizes = DEFAULT_SIGN_SIZES.map((size) =>
      size.id === 'retrato-2' ? { ...size, padding: 8, rows: 3 } : size
    )

    const sheets = plan(
      [sign('h', 'retrato-2'), sign('q', 'paisagem-4', 2)],
      combined,
      sizes
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 'qq'],
      ['portrait', 'h']
    ])
  })
})
