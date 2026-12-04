import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { copyText } from './clipboard'

const setClipboard = (clipboard: Partial<Clipboard> | undefined) =>
  Object.defineProperty(navigator, 'clipboard', {
    value: clipboard,
    configurable: true
  })

describe('copyText', () => {
  let selected: string | undefined
  const execCommand = vi.fn(() => {
    selected = (document.activeElement as HTMLTextAreaElement | null)?.value
    return true
  })

  beforeEach(() => {
    selected = undefined
    execCommand.mockClear()
    Object.defineProperty(document, 'execCommand', {
      value: execCommand,
      configurable: true
    })
  })

  afterEach(() => {
    setClipboard(undefined)
    document.body.replaceChildren()
  })

  it('writes to the clipboard when the browser has it', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    setClipboard({ writeText })

    await expect(copyText('roteiro')).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('roteiro')
    expect(execCommand).not.toHaveBeenCalled()
  })

  it.each([
    ['has no clipboard', undefined],
    [
      'refuses the clipboard',
      { writeText: () => Promise.reject(new Error('denied')) }
    ]
  ])('copies the selection when the browser %s', async (_, clipboard) => {
    setClipboard(clipboard)
    const dialog = document.createElement('div')
    const button = document.createElement('button')
    dialog.append(button)
    document.body.append(dialog)
    button.focus()

    await expect(copyText('- arroz, por: dez reais')).resolves.toBe(true)
    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(selected).toBe('- arroz, por: dez reais')
    expect(dialog.querySelector('textarea')).toBeNull()
    expect(document.activeElement).toBe(button)
  })

  it('fails when the selection command does not copy', async () => {
    execCommand.mockReturnValueOnce(false)

    await expect(copyText('lista')).resolves.toBe(false)
    expect(document.querySelector('textarea')).toBeNull()
  })
})
