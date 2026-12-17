import { useId } from 'react'

import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'
import { Tape, type TapeColors } from '@/app/components/blocks/art/tape'

// Tailwind's yellow-400 and red-600
const YELLOW = 'oklch(85.2% 0.199 91.936)'
const RED = 'oklch(57.7% 0.245 27.325)'

type BlackFridayDecorationsProps = ArtSize & {
  paddingTop: number
  paddingBottom: number
}

const Bolt = ({
  x,
  y,
  size,
  rotate,
  color = YELLOW
}: {
  x: number
  y: number
  size: number
  rotate: number
  color?: string
}) => (
  <path
    transform={`translate(${x} ${y}) rotate(${rotate}) scale(${size / 100})`}
    d="M18 -100 L-46 12 L-4 12 L-20 100 L46 -16 L4 -16 Z"
    fill={color}
    stroke="black"
    strokeOpacity={0.35}
    strokeWidth={6}
    strokeLinejoin="round"
  />
)

const Spark = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <path
    transform={`translate(${x} ${y})`}
    d={`M0 ${-size} Q0 0 ${size} 0 Q0 0 0 ${size} Q0 0 ${-size} 0 Q0 0 0 ${-size} Z`}
    fill={YELLOW}
  />
)

const TAPE_COLORS = {
  stripes: [YELLOW, 'black'],
  band: 'black',
  text: YELLOW
} satisfies TapeColors

// Ornaments drawn in SVG, so the theme needs no image file. The cards cover most of the
// art, so only the margins and the gaps between cards show them (#150)
export const BlackFridayDecorations = ({
  width,
  height,
  paddingTop,
  paddingBottom
}: BlackFridayDecorationsProps) => {
  const sparks = scatter(40, { width, height }, 700)
  const percents = scatter(16, { width, height }, 1300)
  const roomy = paddingTop > 120
  // The side preview and the full view may show a Stories art at once, so a pattern id is unique
  const tapeId = useId()

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {percents.map(({ x, y, size, turn }, index) => (
        <text
          key={index}
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          transform={`rotate(${turn / 6 - 30} ${x} ${y})`}
          fill={index % 3 === 0 ? RED : 'white'}
          fillOpacity={index % 3 === 0 ? 0.55 : 0.12}
          fontSize={60 + size * 90}
          className="font-(family-name:--font-poster-heading)"
        >
          %
        </text>
      ))}
      {sparks.map(({ x, y, size }, index) => (
        <Spark key={index} x={x} y={y} size={4 + size * 10} />
      ))}
      <Bolt x={14} y={height * 0.42} size={120} rotate={12} />
      <Bolt x={width - 12} y={height * 0.7} size={110} rotate={-14} />
      {roomy && (
        <>
          <Tape
            id={`${tapeId}-top`}
            y={paddingTop * 0.5}
            width={width}
            rotate={-6}
            text="BLACK FRIDAY"
            colors={TAPE_COLORS}
          />
          <Tape
            id={`${tapeId}-bottom`}
            y={height - paddingBottom * 0.48}
            width={width}
            rotate={5}
            text="BLACK FRIDAY"
            colors={TAPE_COLORS}
          />
          <Bolt x={90} y={paddingTop * 0.5 - 70} size={90} rotate={-18} />
          <Bolt
            x={width - 90}
            y={height - paddingBottom * 0.48 + 80}
            size={90}
            rotate={16}
            color={RED}
          />
        </>
      )}
    </svg>
  )
}
