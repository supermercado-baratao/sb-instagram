const HEX_COLOR_PATTERN = /^#[\da-f]{6}$/i

const toLinear = (channel: number) => {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const getLuminance = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    toLinear(Number.parseInt(hex.slice(start, start + 2), 16))
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

// WCAG 2's contrast ratio, undefined for a color that isn't a hex code
export const getContrastRatio = (first: string, second: string) => {
  if (!HEX_COLOR_PATTERN.test(first) || !HEX_COLOR_PATTERN.test(second)) return
  const [light, dark] = [getLuminance(first), getLuminance(second)].toSorted(
    (a, b) => b - a
  )
  return (light + 0.05) / (dark + 0.05)
}

// Signs and posters only print large text, so WCAG's 3:1 for large text is enough to read them
export const LARGE_TEXT_MIN_CONTRAST = 3
