import {
  Branch,
  LightString,
  Snowflake
} from '@/app/components/blocks/art/christmas-ornaments'
import {
  type ArtSize,
  pseudoRandom
} from '@/app/components/blocks/art/decoration-helpers'

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const ChristmasDecorations = ({
  width,
  height,
  greeting
}: ArtSize & { greeting: boolean }) => {
  const flakes = Array.from({ length: 34 }, (_, index) => ({
    x: pseudoRandom(index + 1) * width,
    y: pseudoRandom(index + 101) * height,
    size: 8 + pseudoRandom(index + 201) * 14
  })).filter(
    // The greeting has no frame behind its text, which the flakes would cross
    ({ x, y }) =>
      !greeting ||
      x < 60 ||
      x > width - 60 ||
      y < height * 0.12 ||
      y > height * 0.91
  )

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {flakes.map((flake, index) => (
        <Snowflake key={index} {...flake} />
      ))}
      <LightString width={width} />
      <Branch flip={false} width={width} />
      <Branch flip width={width} />
      <path
        d={`M0 ${height} L0 ${height - 70} Q ${width * 0.2} ${height - 130} ${width * 0.45} ${height - 80} T ${width} ${height - 95} L${width} ${height} Z`}
        fill="white"
        fillOpacity={0.92}
      />
    </svg>
  )
}
