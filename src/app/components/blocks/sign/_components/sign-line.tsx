import { type FitLimits, fitLine, type SignFont } from '@/models/sign/fit-line'

export type Box = { x: number; y: number; width: number; height: number }

type SignLineProps = {
  text: string
  font: SignFont
  box: Box
  fill: string
  align?: 'start' | 'middle' | 'end'
  limits?: FitLimits
}

const fontFamilies: Record<SignFont, string> = {
  heavy: 'var(--font-sign-heavy)',
  bold: 'var(--font-sign-bold)'
}

const fontWeights: Record<SignFont, number> = { heavy: 400, bold: 700 }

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
  const { fontSize, textLength, baseline } = fitLine(text, font, box, limits)

  return (
    <text
      x={getAnchorX(box, align)}
      y={box.y + baseline}
      textAnchor={align}
      textLength={textLength}
      lengthAdjust="spacingAndGlyphs"
      fontSize={fontSize}
      fontFamily={fontFamilies[font]}
      fontWeight={fontWeights[font]}
      fill={fill}
    >
      {text}
    </text>
  )
}
