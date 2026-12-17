const TAPE_HEIGHT = 74

export type TapeColors = {
  stripes: [string, string]
  band: string
  text: string
}

type TapeProps = {
  id: string
  y: number
  width: number
  rotate: number
  text: string
  colors: TapeColors
}

// Instagram covers the Stories margins with its own controls, so only an ornament goes there
export const Tape = ({ id, y, width, rotate, text, colors }: TapeProps) => {
  const length = width * 1.4
  const words = Array.from({ length: 6 }, () => text).join('  ★  ')
  return (
    <g transform={`translate(${width / 2} ${y}) rotate(${rotate})`}>
      <defs>
        <pattern
          id={id}
          width={56}
          height={TAPE_HEIGHT}
          patternUnits="userSpaceOnUse"
          patternTransform="skewX(-40)"
        >
          <rect width={56} height={TAPE_HEIGHT} fill={colors.stripes[0]} />
          <rect width={28} height={TAPE_HEIGHT} fill={colors.stripes[1]} />
        </pattern>
      </defs>
      <rect
        x={-length / 2}
        y={-TAPE_HEIGHT / 2}
        width={length}
        height={TAPE_HEIGHT}
        fill={`url(#${id})`}
      />
      <rect
        x={-length / 2}
        y={-TAPE_HEIGHT / 2 + 12}
        width={length}
        height={TAPE_HEIGHT - 24}
        fill={colors.band}
      />
      <text
        x={0}
        y={1}
        textAnchor="middle"
        dominantBaseline="central"
        fill={colors.text}
        fontSize={34}
        letterSpacing={3}
        className="font-(family-name:--font-poster-heading)"
      >
        {words}
      </text>
    </g>
  )
}
