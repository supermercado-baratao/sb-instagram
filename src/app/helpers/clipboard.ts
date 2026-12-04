// The browser only has `navigator.clipboard` in a secure context, and the store opens the instance
// by its network address over http (#139), where the selection command still copies
const copyBySelection = (text: string) => {
  const active = document.activeElement
  // Next to the focused button, so an open dialog's focus trap and `inert` outside it never get in
  // the way
  const container =
    active instanceof HTMLElement && active.parentElement
      ? active.parentElement
      : document.body
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true
  Object.assign(field.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    opacity: '0',
    pointerEvents: 'none'
  })
  container.append(field)
  try {
    field.focus({ preventScroll: true })
    field.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (active instanceof HTMLElement) active.focus({ preventScroll: true })
  }
}

export const copyText = async (text: string) => {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // A denied permission still lets the selection command copy
    }
  }
  return copyBySelection(text)
}
