import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'

// Tailwind's red-500, yellow-400, green-500, blue-500, pink-400, orange-400, amber-800 and
// amber-950
const RED = 'oklch(63.7% 0.237 25.331)'
const YELLOW = 'oklch(85.2% 0.199 91.936)'
const GREEN = 'oklch(72.3% 0.219 149.579)'
const BLUE = 'oklch(62.3% 0.214 259.815)'
const PINK = 'oklch(71.8% 0.202 349.761)'
const FLAME = 'oklch(75% 0.183 55.934)'
const WOOD = 'oklch(47.3% 0.137 46.201)'
const WOOD_DARK = 'oklch(27.9% 0.077 45.635)'

const FLAG_COLORS = [RED, YELLOW, GREEN, BLUE, 'white', PINK]

// A string of paper flags hanging between two points, each flag cut in a V at the bottom
const Bunting = ({
  x1,
  y1,
  x2,
  y2,
  sag,
  count,
  offset = 0
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  sag: number
  count: number
  offset?: number
}) => {
  const point = (t: number) => ({
    x: x1 + (x2 - x1) * t,
    y: y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag
  })
  const flagWidth = (Math.hypot(x2 - x1, y2 - y1) / count) * 0.78
  return (
    <g>
      <path
        d={`M${Array.from({ length: 41 }, (_, index) => {
          const { x, y } = point(index / 40)
          return `${x} ${y}`
        }).join(' L')}`}
        fill="none"
        stroke="white"
        strokeOpacity={0.8}
        strokeWidth={3}
      />
      {Array.from({ length: count }, (_, index) => {
        const { x, y } = point((index + 0.5) / count)
        const half = flagWidth / 2
        const height = flagWidth * 1.2
        return (
          <path
            key={index}
            d={`M${x - half} ${y} L${x + half} ${y} L${x + half} ${y + height} L${x} ${y + height * 0.72} L${x - half} ${y + height} Z`}
            fill={FLAG_COLORS[(index + offset) % FLAG_COLORS.length]}
            transform={`rotate(${((index % 3) - 1) * 4} ${x} ${y})`}
          />
        )
      })}
    </g>
  )
}

const Bonfire = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle cx={0} cy={-50} r={150} fill="url(#notice-bonfire-glow)" />
    <path
      d="M-60 0 C-80 -50 -40 -70 -36 -120 C-10 -90 -4 -70 0 -150 C24 -100 50 -90 40 -130 C80 -80 84 -40 60 0 Z"
      fill={RED}
    />
    <path
      d="M-36 0 C-50 -40 -20 -50 -16 -84 C0 -60 6 -50 10 -100 C28 -70 44 -50 36 0 Z"
      fill={FLAME}
    />
    <path
      d="M-16 0 C-22 -24 -6 -30 0 -52 C10 -30 20 -24 16 0 Z"
      fill={YELLOW}
    />
    {[-1, 1].map((side) => (
      <rect
        key={side}
        x={-80}
        y={-10}
        width={160}
        height={26}
        rx={13}
        fill={side === 1 ? WOOD : WOOD_DARK}
        transform={`rotate(${side * 14})`}
      />
    ))}
  </g>
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const JuneFestivalDecorations = ({ width, height }: ArtSize) => {
  // Kept to the edges, so the sparks never crowd the logo and the title
  const sparks = scatter(70, { width, height }, 1800).filter(
    ({ x, y }) => x < 130 || x > width - 130 || y > height - 220
  )

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      <defs>
        <radialGradient id="notice-bonfire-glow">
          <stop offset="0%" stopColor={YELLOW} stopOpacity={0.5} />
          <stop offset="100%" stopColor={YELLOW} stopOpacity={0} />
        </radialGradient>
      </defs>
      {sparks.map(({ x, y, size }, index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={2 + size * 4}
          fill={index % 2 ? YELLOW : FLAME}
          fillOpacity={0.8}
        />
      ))}
      <Bunting x1={-20} y1={-4} x2={width + 20} y2={-4} sag={10} count={20} />
      <Bunting
        x1={-20}
        y1={110}
        x2={300}
        y2={-10}
        sag={40}
        count={6}
        offset={2}
      />
      <Bunting
        x1={width + 20}
        y1={110}
        x2={width - 300}
        y2={-10}
        sag={40}
        count={6}
        offset={4}
      />
      <Bonfire x={110} y={height - 30} size={0.95} />
      <Bonfire x={width - 110} y={height - 30} size={0.8} />
    </svg>
  )
}
