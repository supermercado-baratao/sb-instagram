import { describe, expect, test } from 'vitest'

import { getSignSheets, type SignSheetPlan } from './sheets'
import type { SignSizeId } from './sign'

type TestSign = { id: string; size: SignSizeId; copies: number }

const sign = (id: string, size: SignSizeId, copies = 1): TestSign => ({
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

describe('getSignSheets', () => {
  test('gives each size its own sheets, in the order of the sizes, when not combining', () => {
    const sheets = getSignSheets(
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
    const sheets = getSignSheets(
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
    const sheets = getSignSheets(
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
    const sheets = getSignSheets(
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
    const sheets = getSignSheets(
      [sign('h', 'retrato-2'), sign('s', 'faixa')],
      combined
    )

    expect(describeSheets(sheets)).toEqual([
      ['landscape', 's'],
      ['portrait', 'h']
    ])
  })

  test('keeps a full sheet sign alone', () => {
    const sheets = getSignSheets(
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
    expect(getSignSheets([], combined)).toEqual([])
  })
})
