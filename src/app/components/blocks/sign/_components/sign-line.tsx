import { getFontFamily } from '@/models/font/font'
import { type FitLimits, fitLine } from '@/models/sign/fit-line'
import type { DefaultSignFont, SignFace } from '@/models/sign/profile'

export type Box = { x: number; y: number; width: number; height: number }

type SignLineProps = {
  text: string
  font: SignFace
  box: Box
  fill: string
  align?: 'start' | 'middle' | 'end'
  limits?: FitLimits
}

const defaultFamilies: Record<DefaultSignFont, string> = {
  heavy: 'var(--font-sign-heavy)',
  bold: 'var(--font-sign-bold)'
}

const defaultWeights: Record<DefaultSignFont, number> = {
  heavy: 400,
  bold: 700
}

// An uploaded font has a single weight, so asking for another would make the browser fake one.
// The default stays behind it while the file loads
const getFontStyle = ({ font, fallback }: SignFace) =>
  font
    ? {
        fontFamily: `"${getFontFamily(font.id)}", ${defaultFamilies[fallback]}`,
        fontWeight: 400
      }
    : {
        fontFamily: defaultFamilies[fallback],
        fontWeight: defaultWeights[fallback]
      }

const getAnchorX = (box: Box, align: SignLineProps['align']) => {
  if (align === 'start') return box.x
  if (align === 'end') return box.x + box.width
  return box.x + box.width / 2
}

export const SignLine = ({
  text,
  font,
  box,
  fill,
  align = 'middle',
  limits
}: SignLineProps) => {
  if (!text) return null
  const { fontSize, textLength, baseline } = fitLine(
    text,
    font.metrics,
    box,
    limits
  )

  return (
    <text
      x={getAnchorX(box, align)}
      y={box.y + baseline}
      textAnchor={align}
      textLength={textLength}
      lengthAdjust="spacingAndGlyphs"
      fontSize={fontSize}
      {...getFontStyle(font)}
      fill={fill}
    >
      {text}
    </text>
  )
}
