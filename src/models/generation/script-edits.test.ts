import { describe, expect, test } from 'vitest'

import type { RadioScript } from '@/models/radio-ad/radio-script'

import {
  getEditedRadioScript,
  getOriginalBlockText,
  isAudioBeforeEdit,
  isBlockEdited,
  type ScriptEdit,
  setScriptEdit,
  WHOLE_SCRIPT_BLOCK
} from './script-edits'

const script: RadioScript = {
  version: 3,
  script: 'Abertura\n\n- arroz: dez\n\nFechamento',
  blocks: [
    { pageNumber: 1, text: 'Abertura\n\n- arroz: dez' },
    { pageNumber: 2, text: 'Fechamento' }
  ],
  list: [{ number: 1, text: 'arroz', price: '10,00' }]
}

// Recorded before the script was cut by page (#73)
const wholeScript: RadioScript = {
  version: 2,
  script: 'Tudo junto',
  list: [],
  unusedPages: [],
  missingPageCount: 0
}

describe('getEditedRadioScript', () => {
  test('replaces the edited block and joins the script again', () => {
    const edited = getEditedRadioScript(script, [
      { block: 2, text: '[animado] Fechamento!', editedAt: 1 }
    ])

    expect(edited.blocks?.map(({ text }) => text)).toEqual([
      'Abertura\n\n- arroz: dez',
      '[animado] Fechamento!'
    ])
    expect(edited.script).toBe(
      'Abertura\n\n- arroz: dez\n\n[animado] Fechamento!'
    )
    expect(edited.list).toBe(script.list)
  })

  test('keeps the original of a restored block', () => {
    expect(
      getEditedRadioScript(script, [{ block: 1, text: null, editedAt: 1 }])
    ).toEqual(script)
  })

  test('edits the whole text of a script recorded before the blocks', () => {
    expect(
      getEditedRadioScript(wholeScript, [
        { block: WHOLE_SCRIPT_BLOCK, text: 'Outro texto', editedAt: 1 }
      ]).script
    ).toBe('Outro texto')
  })
})

describe('getOriginalBlockText', () => {
  test('finds the block by page, or the whole script before the blocks', () => {
    expect(getOriginalBlockText(script, 2)).toBe('Fechamento')
    expect(getOriginalBlockText(script, 3)).toBe('')
    expect(getOriginalBlockText(wholeScript, WHOLE_SCRIPT_BLOCK)).toBe(
      'Tudo junto'
    )
  })
})

describe('setScriptEdit', () => {
  test('stores a trimmed text in block order', () => {
    const edits: ScriptEdit[] = [{ block: 2, text: 'Fim', editedAt: 1 }]

    expect(
      setScriptEdit(edits, 'Abertura', {
        block: 1,
        text: '  Olá!  \n',
        editedAt: 5
      })
    ).toEqual([
      { block: 1, text: 'Olá!', editedAt: 5 },
      { block: 2, text: 'Fim', editedAt: 1 }
    ])
  })

  test('restores the original for a blank text or the original itself, keeping when', () => {
    const edits: ScriptEdit[] = [{ block: 1, text: 'Olá!', editedAt: 1 }]

    expect(
      setScriptEdit(edits, 'Abertura', { block: 1, text: ' ', editedAt: 5 })
    ).toEqual([{ block: 1, text: null, editedAt: 5 }])
    expect(
      setScriptEdit(edits, 'Abertura', {
        block: 1,
        text: 'Abertura\n',
        editedAt: 5
      })
    ).toEqual([{ block: 1, text: null, editedAt: 5 }])
  })

  test('changes nothing when the block already speaks the text', () => {
    expect(
      setScriptEdit([], 'Abertura', { block: 1, text: 'Abertura', editedAt: 5 })
    ).toBeUndefined()
    expect(
      setScriptEdit([{ block: 1, text: 'Olá!', editedAt: 1 }], 'Abertura', {
        block: 1,
        text: 'Olá!',
        editedAt: 5
      })
    ).toBeUndefined()
  })
})

describe('isBlockEdited', () => {
  test('is false for a block never edited or restored', () => {
    const edits: ScriptEdit[] = [
      { block: 1, text: 'Olá!', editedAt: 1 },
      { block: 2, text: null, editedAt: 1 }
    ]

    expect(isBlockEdited(edits, 1)).toBe(true)
    expect(isBlockEdited(edits, 2)).toBe(false)
    expect(isBlockEdited(edits, 3)).toBe(false)
  })
})

describe('isAudioBeforeEdit', () => {
  test('marks an audio older than the last change, a restore included', () => {
    const edits: ScriptEdit[] = [{ block: 1, text: null, editedAt: 10 }]

    expect(isAudioBeforeEdit(edits, { block: 1, createdAt: 5 })).toBe(true)
    expect(isAudioBeforeEdit(edits, { block: 1, createdAt: 20 })).toBe(false)
    expect(isAudioBeforeEdit(edits, { block: 2, createdAt: 5 })).toBe(false)
  })
})
