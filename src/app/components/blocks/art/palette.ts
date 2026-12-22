import type { CSSProperties } from 'react'

import type { PosterTemplate } from '@/models/poster/poster'

// A template stores only two colors, so the shades the art needs are derived from them
// with relative colors, which keeps the hue and chroma the store picked
const shade = (color: string, lightness: string, chroma = 'c', alpha = '1') =>
  `oklch(from ${color} ${lightness} ${chroma} h / ${alpha})`

const tint = (color: string) => shade(color, '0.95', 'calc(c * 0.25)')

// Tailwind's yellow-400, copied since Tailwind only emits the theme variables a class uses
const YELLOW_400 = 'oklch(85.2% 0.199 91.936)'

// A part the store painted (#107) takes its own color and the shades derived from it; one left
// alone keeps the exact shade the art drew before, so a template with no part changed never
// changes. `--poster-primary` and `--poster-accent` are the background's and the highlight's,
// which the ornaments and the borders follow
export const getPosterPalette = ({
  colors: { primary, accent },
  partColors: parts = {}
}: Pick<PosterTemplate, 'colors' | 'partColors'>) => {
  const background = parts.background ?? primary
  const highlight = parts.highlight ?? accent
  const label = parts.label ?? primary
  const primaryTint = tint(primary)

  return {
    '--poster-primary': background,
    '--poster-primary-deep': shade(background, 'calc(l - 0.08)'),
    '--poster-primary-bright': shade(background, 'calc(l + 0.14)'),
    '--poster-primary-light': shade(background, 'calc(l + 0.28)'),
    '--poster-primary-tint': tint(background),
    '--poster-primary-label': shade(background, '0.88', 'calc(c * 0.4)'),
    '--poster-shadow': shade(background, '0.15', 'c', '0.45'),
    '--poster-accent': highlight,
    '--poster-accent-dark': shade(highlight, 'calc(l - 0.12)'),
    '--poster-accent-glow': shade(highlight, 'l', 'c', '0.55'),
    '--poster-accent-shadow': shade(highlight, '0.2', 'c', '0.6'),
    '--poster-highlight-title': parts.highlightTitle ?? YELLOW_400,
    '--poster-highlight-text': parts.highlightText ?? 'white',
    '--poster-brand-box': parts.brandBox ?? 'white',
    '--poster-brand-box-tint': parts.brandBox
      ? shade(parts.brandBox, 'calc(l - 0.04)')
      : primaryTint,
    '--poster-brand-text': parts.brandText ?? primary,
    '--poster-notice-brand-text': parts.noticeBrandText ?? 'white',
    '--poster-card': parts.card ?? 'white',
    '--poster-card-tint': parts.card
      ? shade(parts.card, 'calc(l - 0.04)')
      : primaryTint,
    '--poster-card-text': parts.cardText ?? primary,
    '--poster-card-text-deep':
      parts.cardText ?? shade(primary, 'calc(l - 0.08)'),
    '--poster-label': label,
    '--poster-label-bright': shade(label, 'calc(l + 0.14)'),
    '--poster-label-text': parts.labelText ?? 'white',
    '--poster-price-tag': parts.priceTag ?? 'white',
    '--poster-price': parts.price ?? shade(primary, 'calc(l - 0.08)'),
    '--poster-price-details': parts.priceDetails ?? accent
  } as CSSProperties
}
