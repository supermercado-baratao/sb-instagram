import { useId } from 'react'

import {
  Bauble,
  Branch,
  GOLD,
  LightString,
  PINE_DARK,
  PineRope,
  RED,
  Snowflake
} from '@/app/components/blocks/art/christmas-ornaments'
import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'
import { Tape, type TapeColors } from '@/app/components/blocks/art/tape'

type ChristmasDecorationsProps = ArtSize & {
  paddingTop: number
  paddingBottom: number
}

const TAPE_COLORS = {
  stripes: [RED, 'white'],
  band: PINE_DARK,
  text: GOLD
} satisfies TapeColors

const isRoomy = (paddingTop: number) => paddingTop > 120

// Snowflakes behind the cards, and in the Stories margins the garland and the tape, where
// Instagram's own controls may cover them (#165)
export const ChristmasBackground = ({
  width,
  height,
  paddingTop,
  paddingBottom
}: ChristmasDecorationsProps) => {
  const flakes = scatter(48, { width, height }, 900)
  const tapeId = useId()
  const roomy = isRoomy(paddingTop)

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {flakes.map(({ x, y, size }, index) => (
        <Snowflake key={index} x={x} y={y} size={8 + size * 16} />
      ))}
      {roomy && (
        <>
          <LightString width={width} />
          <Branch flip={false} width={width} />
          <Branch flip width={width} />
          <path
            d={`M0 ${height} L0 ${height - 70} Q ${width * 0.2} ${height - 130} ${width * 0.45} ${height - 80} T ${width} ${height - 95} L${width} ${height} Z`}
            fill="white"
            fillOpacity={0.92}
          />
          <Tape
            id={tapeId}
            y={height - paddingBottom * 0.62}
            width={width}
            rotate={-4}
            text="FELIZ NATAL!"
            colors={TAPE_COLORS}
          />
        </>
      )}
    </svg>
  )
}

// In the gap between the header's frames and in the side margins, the only room the feed leaves
const getFeedBaubles = (width: number) => [
  { x: 12, y: 96, radius: 10, color: GOLD, string: 92 },
  { x: 385, y: 78, radius: 14, color: RED, string: 74 },
  { x: width - 12, y: 124, radius: 10, color: GOLD, string: 120 }
]

// The feed has no margin above the header, so a thin rope with lights hangs in front of its frames.
// The Stories draw the whole garland in their margin, behind the header
export const ChristmasGarland = ({
  width,
  height,
  paddingTop
}: Omit<ChristmasDecorationsProps, 'paddingBottom'>) =>
  isRoomy(paddingTop) ? null : (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      <PineRope width={width} y={4} length={22} />
      {getFeedBaubles(width).map((bauble, index) => (
        <Bauble key={index} {...bauble} />
      ))}
      <g transform="scale(0.5)">
        <LightString width={width * 2} y={0} />
      </g>
    </svg>
  )
