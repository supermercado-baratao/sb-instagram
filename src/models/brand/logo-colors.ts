import { getContrastRatio } from '@/models/poster/contrast'
import { POSTER_WHITE } from '@/models/poster/part-colors'

export type LogoColors = { primary: string; accent?: string }

const HUE_BUCKETS = 24
// Below it a pixel reads as gray, black or white, which a template never takes from the logo
const MIN_SATURATION = 0.25
const MAX_LIGHTNESS = 0.94
const MIN_ALPHA = 200
// A hue that only an outline or a detail of the logo has is no brand color
const MIN_SHARE = 0.04

type Bucket = { count: number; red: number; green: number; blue: number }

const toHex = (value: number) => Math.round(value).toString(16).padStart(2, '0')

const toColor = ({ red, green, blue, count }: Bucket) =>
  `#${toHex(red / count)}${toHex(green / count)}${toHex(blue / count)}`

const getHueBucket = (red: number, green: number, blue: number) => {
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const chroma = max - min
  const lightness = (max + min) / 2 / 255
  const saturation =
    chroma === 0 ? 0 : chroma / (255 - Math.abs(max + min - 255))
  if (saturation < MIN_SATURATION || lightness > MAX_LIGHTNESS) return

  let hue: number
  if (max === red) hue = ((green - blue) / chroma + 6) % 6
  else if (max === green) hue = (blue - red) / chroma + 2
  else hue = (red - green) / chroma + 4
  return Math.floor((hue / 6) * HUE_BUCKETS) % HUE_BUCKETS
}

// The two most used hues of the logo (RGBA pixels), the darker one as the template's main color,
// which the poster's background takes, and the other as its highlight (#107). Undefined for a
// logo with no color of its own, such as a black one
export const suggestLogoColors = (
  pixels: ArrayLike<number>
): LogoColors | undefined => {
  const buckets = new Map<number, Bucket>()
  let total = 0
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if (pixels[index + 3] < MIN_ALPHA) continue
    const [red, green, blue] = [
      pixels[index],
      pixels[index + 1],
      pixels[index + 2]
    ]
    const hue = getHueBucket(red, green, blue)
    if (hue === undefined) continue
    const bucket = buckets.get(hue) ?? { count: 0, red: 0, green: 0, blue: 0 }
    bucket.count++
    bucket.red += red
    bucket.green += green
    bucket.blue += blue
    buckets.set(hue, bucket)
    total++
  }

  const [first, second] = buckets
    .values()
    .filter(({ count }) => count / total >= MIN_SHARE)
    .toArray()
    .toSorted((a, b) => b.count - a.count)
  if (!first) return
  if (!second) return { primary: toColor(first) }

  // The darker one is the one white text reads best on
  const [dark, bright] = [toColor(first), toColor(second)].toSorted(
    (a, b) =>
      (getContrastRatio(b, POSTER_WHITE) ?? 0) -
      (getContrastRatio(a, POSTER_WHITE) ?? 0)
  )
  return { primary: dark, accent: bright }
}
