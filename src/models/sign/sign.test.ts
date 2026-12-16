import { expect, test } from 'vitest'

import { getSheetCells, getSignSize, toSignCase } from './sign'

test('getSheetCells splits the sheet evenly', () => {
  expect(getSheetCells(getSignSize('paisagem-4'))).toEqual([
    { x: 0, y: 0, width: 148.5, height: 105 },
    { x: 148.5, y: 0, width: 148.5, height: 105 },
    { x: 0, y: 105, width: 148.5, height: 105 },
    { x: 148.5, y: 105, width: 148.5, height: 105 }
  ])
})

test('getSheetCells centers the 28 x 5 cm strips on the sheet', () => {
  const cells = getSheetCells(getSignSize('faixa'))

  expect(cells).toHaveLength(4)
  expect(cells[0]).toEqual({ x: 8.5, y: 5, width: 280, height: 50 })
  expect(cells[3].y).toBe(155)
})

test('toSignCase writes the text in capitals, accents included', () => {
  expect(toSignCase('  pão de   açúcar ')).toBe('PÃO DE AÇÚCAR')
})
