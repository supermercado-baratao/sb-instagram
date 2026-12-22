import { describe, expect, test } from 'vitest'

import { toSignCase } from './sign'
import {
  assignSignSizeIds,
  DEFAULT_SIGN_SIZES,
  describeSignSize,
  duplicateSignSize,
  getModeChanges,
  getSheetCells,
  getSignSize,
  getSignSizesError,
  type SignSize,
  type SignSizeDraft,
  suggestSignLayout
} from './size'

const size = (id: string) => getSignSize(DEFAULT_SIGN_SIZES, id)

const draft = (changes: Partial<SignSizeDraft> = {}): SignSizeDraft => ({
  ...size('paisagem-4'),
  id: null,
  name: 'Gôndola',
  ...changes
})

test('getSheetCells splits the sheet evenly', () => {
  expect(getSheetCells(size('paisagem-4'))).toEqual([
    { x: 0, y: 0, width: 148.5, height: 105 },
    { x: 148.5, y: 0, width: 148.5, height: 105 },
    { x: 0, y: 105, width: 148.5, height: 105 },
    { x: 148.5, y: 105, width: 148.5, height: 105 }
  ])
})

test('getSheetCells centers the 28 x 5 cm strips on the sheet', () => {
  const cells = getSheetCells(size('faixa'))

  expect(cells).toHaveLength(4)
  expect(cells[0]).toEqual({ x: 8.5, y: 5, width: 280, height: 50 })
  expect(cells[3].y).toBe(155)
})

test('getSheetCells fits as many signs of the measures as the sheet takes, centered', () => {
  const cells = getSheetCells({
    ...draft({ mode: 'measures', width: 90, height: 60 }),
    id: 'x'
  } satisfies SignSize)

  expect(cells).toHaveLength(9)
  expect(cells[0]).toEqual({ x: 13.5, y: 15, width: 90, height: 60 })
  expect(cells[8]).toEqual({ x: 193.5, y: 135, width: 90, height: 60 })
})

test('getSignSize falls back to the first size for one removed since', () => {
  expect(getSignSize(DEFAULT_SIGN_SIZES, 'removido').id).toBe('paisagem-1')
})

test('describeSignSize gives the measures and how many fit', () => {
  expect(describeSignSize(size('paisagem-4'))).toBe(
    'Placa de 148,5 x 105 mm, 4 por folha'
  )
  expect(describeSignSize(size('faixa'))).toBe(
    'Placa de 280 x 50 mm, 4 por folha'
  )
})

test('suggestSignLayout puts the price beside the text of a much wider sign', () => {
  expect(suggestSignLayout({ width: 280, height: 50 })).toBe('strip')
  expect(suggestSignLayout({ width: 148.5, height: 105 })).toBe('box')
})

describe('getSignSizesError', () => {
  test('takes the default sizes', () => {
    expect(getSignSizesError(DEFAULT_SIGN_SIZES)).toBeUndefined()
  })

  test.each([
    [[], 'sizes', 'Crie pelo menos um tamanho.'],
    [[draft({ name: ' ' })], 'name', 'Dê um nome para cada tamanho.'],
    [
      [draft(), draft({ name: 'gôndola ' })],
      'name',
      'Cada tamanho precisa de um nome diferente.'
    ],
    [[draft({ columns: 0 })], 'columns', 'As colunas vão de 1 a 8.'],
    [[draft({ rows: 1.5 })], 'rows', 'As linhas vão de 1 a 8.'],
    [
      [draft({ mode: 'measures', width: 300 })],
      'width',
      'A largura vai de 20 a 297 mm nesta folha.'
    ],
    [
      [draft({ mode: 'measures', orientation: 'portrait', height: 15 })],
      'height',
      'A altura vai de 20 a 297 mm nesta folha.'
    ],
    [
      [draft({ mode: 'measures', width: 30, height: 20, padding: 6 })],
      'padding',
      'A margem interna não deixa espaço para o texto nessa placa.'
    ]
  ] as const)('refuses %j', (sizes, field, message) => {
    expect(getSignSizesError([...sizes])).toMatchObject({ field, message })
  })

  test('points at the size with the problem', () => {
    expect(
      getSignSizesError([draft(), draft({ name: 'Outra', columns: 9 })])
    ).toMatchObject({ index: 1, field: 'columns' })
  })
})

test('assignSignSizeIds keeps the ids and never gives a new size one in use', () => {
  const sizes = assignSignSizeIds(
    [
      { ...size('faixa'), name: 'Faixa renomeada' },
      draft({ name: 'Paisagem, 4 por folha' }),
      draft({ name: 'Faixa' })
    ],
    ['paisagem-4-por-folha', 'faixa']
  )

  expect(sizes.map(({ id }) => id)).toEqual([
    'faixa',
    'paisagem-4-por-folha-2',
    'faixa-2'
  ])
})

test('duplicateSignSize copies the size under a free name and no id', () => {
  const copy = duplicateSignSize(size('faixa'), [
    size('faixa'),
    draft({ name: 'Faixa de gôndola, 28 x 5 cm (cópia)' })
  ])

  expect(copy).toMatchObject({
    id: null,
    name: 'Faixa de gôndola, 28 x 5 cm (cópia) 2',
    width: 280,
    height: 50
  })
})

test('getModeChanges starts the measures from what the grid gives, and back', () => {
  expect(getModeChanges(size('paisagem-4'), 'measures')).toEqual({
    mode: 'measures',
    width: 148.5,
    height: 105
  })
  expect(getModeChanges(size('faixa'), 'grid')).toEqual({
    mode: 'grid',
    columns: 1,
    rows: 4
  })
})

test('toSignCase writes the text in capitals, accents included', () => {
  expect(toSignCase('  pão de   açúcar ')).toBe('PÃO DE AÇÚCAR')
})
