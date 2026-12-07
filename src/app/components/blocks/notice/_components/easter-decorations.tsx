import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'

// Tailwind's pink-300, sky-300, lime-300, violet-300, yellow-200 and pink-200
const PINK = 'oklch(82.3% 0.12 346.018)'
const SKY = 'oklch(82.8% 0.111 230.318)'
const LIME = 'oklch(89.7% 0.196 126.665)'
const VIOLET = 'oklch(81.1% 0.111 293.571)'
const CREAM = 'oklch(94.5% 0.129 101.54)'
const BLUSH = 'oklch(89.9% 0.061 343.231)'

const EGG_PATH =
  'M0 -1 C0.42 -1 0.72 -0.32 0.72 0.22 C0.72 0.7 0.4 1 0 1 C-0.4 1 -0.72 0.7 -0.72 0.22 C-0.72 -0.32 -0.42 -1 0 -1 Z'

const Egg = ({
  id,
  x,
  y,
  size,
  rotate,
  color,
  stripe
}: {
  id: string
  x: number
  y: number
  size: number
  rotate: number
  color: string
  stripe: string
}) => {
  const zigzag = Array.from(
    { length: 9 },
    (_, index) => `${-0.8 + index * 0.2} ${index % 2 ? 0.08 : -0.08}`
  ).join(' L')
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${size})`}>
      <clipPath id={id}>
        <path d={EGG_PATH} />
      </clipPath>
      <path d={EGG_PATH} fill={color} />
      <g clipPath={`url(#${id})`}>
        <path
          d={`M${zigzag}`}
          transform="translate(0 -0.3)"
          fill="none"
          stroke={stripe}
          strokeWidth={0.12}
          strokeLinejoin="round"
        />
        <rect x={-1} y={0.18} width={2} height={0.14} fill="white" />
        {[-0.36, 0, 0.36].map((dotX) => (
          <circle key={dotX} cx={dotX} cy={0.56} r={0.08} fill={stripe} />
        ))}
      </g>
      <path
        d={EGG_PATH}
        fill="none"
        stroke="white"
        strokeWidth={0.05}
        strokeOpacity={0.9}
      />
    </g>
  )
}

const BunnyEars = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {[-1, 1].map((side) => (
      <g key={side} transform={`rotate(${side * 14})`}>
        <ellipse cx={side * 46} cy={-110} rx={42} ry={120} fill="white" />
        <ellipse cx={side * 46} cy={-100} rx={22} ry={88} fill={BLUSH} />
      </g>
    ))}
  </g>
)

const Flower = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[0, 72, 144, 216, 288].map((turn) => (
      <ellipse
        key={turn}
        cx={0}
        cy={-10}
        rx={7}
        ry={10}
        fill="white"
        fillOpacity={0.9}
        transform={`rotate(${turn})`}
      />
    ))}
    <circle r={6} fill={CREAM} />
  </g>
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const EasterDecorations = ({ width, height }: ArtSize) => {
  // Kept to the edges, so the flowers never crowd the logo and the title
  const flowers = scatter(60, { width, height }, 1500).filter(
    ({ x, y }) => x < 130 || x > width - 130 || y > height - 200
  )
  const eggs = [
    { x: 90, y: height - 90, size: 92, rotate: -18, color: PINK, stripe: SKY },
    {
      x: 220,
      y: height - 50,
      size: 70,
      rotate: 12,
      color: LIME,
      stripe: VIOLET
    },
    {
      x: width - 95,
      y: height - 85,
      size: 96,
      rotate: 16,
      color: SKY,
      stripe: PINK
    },
    {
      x: width - 230,
      y: height - 40,
      size: 66,
      rotate: -10,
      color: CREAM,
      stripe: PINK
    },
    {
      x: width - 90,
      y: 210,
      size: 72,
      rotate: 20,
      color: VIOLET,
      stripe: CREAM
    }
  ]

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {flowers.map(({ x, y, size }, index) => (
        <Flower key={index} x={x} y={y} size={0.8 + size * 0.8} />
      ))}
      <BunnyEars x={150} y={250} />
      {eggs.map((egg, index) => (
        <Egg key={index} id={`notice-egg-${index}`} {...egg} />
      ))}
    </svg>
  )
}
