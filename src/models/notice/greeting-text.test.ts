import { describe, expect, test } from 'vitest'

import { getGreetingParagraphs } from './greeting-text'

describe('getGreetingParagraphs', () => {
  test('splits the paragraphs at blank lines and the highlights at asterisks', () => {
    expect(
      getGreetingParagraphs(
        'Aos *clientes e amigos*, obrigado!\n\nBoas festas!'
      )
    ).toEqual([
      [
        { text: 'Aos ', highlighted: false },
        { text: 'clientes e amigos', highlighted: true },
        { text: ', obrigado!', highlighted: false }
      ],
      [{ text: 'Boas festas!', highlighted: false }]
    ])
  })

  test('keeps a single line break and an asterisk with no pair', () => {
    expect(getGreetingParagraphs('Boas\nfestas* a todos')).toEqual([
      [{ text: 'Boas\nfestas* a todos', highlighted: false }]
    ])
  })

  test('has no paragraph for a blank message', () => {
    expect(getGreetingParagraphs(' \n\n ')).toEqual([])
  })
})
