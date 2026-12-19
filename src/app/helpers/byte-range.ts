// Undefined for no range, several or one outside the file, which may all be answered with the
// whole file (https://httpwg.org/specs/rfc9110.html#field.range)
export const parseByteRange = (header: string | null, size: number) => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '')
  if (!match) return
  const [, first, last] = match
  if (first === '' && last === '') return
  const start = first === '' ? Math.max(0, size - Number(last)) : Number(first)
  const end =
    first === '' || last === '' ? size - 1 : Math.min(Number(last), size - 1)
  return start <= end ? { start, end } : undefined
}
