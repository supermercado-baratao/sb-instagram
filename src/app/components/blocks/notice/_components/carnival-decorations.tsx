import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'

// Tailwind's yellow-300, lime-400, cyan-300 and pink-400
const YELLOW = 'oklch(90.5% 0.182 98.111)'
const LIME = 'oklch(84.1% 0.238 128.85)'
const CYAN = 'oklch(86.5% 0.127 207.078)'
const PINK = 'oklch(71.8% 0.202 349.761)'

const COLORS = [YELLOW, LIME, CYAN, PINK, 'white']

// A ribbon thrown in a wave, drawn as a curl along a straight line
const Streamer = ({
  x1,
  y1,
  x2,
  y2,
  color,
  curls
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  curls: number
}) => {
  const steps = curls * 16
  const length = Math.hypot(x2 - x1, y2 - y1)
  const nx = -(y2 - y1) / length
  const ny = (x2 - x1) / length
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps
    const wave = Math.sin(t * curls * Math.PI * 2) * 26
    const loop = Math.cos(t * curls * Math.PI * 2) * 14
    return `${x1 + (x2 - x1) * t + nx * wave + ((x2 - x1) / length) * loop} ${y1 + (y2 - y1) * t + ny * wave + ((y2 - y1) / length) * loop}`
  })
  return (
    <path
      d={`M${points.join(' L')}`}
      fill="none"
      stroke={color}
      strokeWidth={9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

const Mask = ({ x, y, rotate }: { x: number; y: number; rotate: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <ellipse
      cx={-40}
      cy={-78}
      rx={16}
      ry={52}
      fill={CYAN}
      transform="rotate(-24 -40 -78)"
    />
    <ellipse cx={0} cy={-92} rx={16} ry={58} fill={PINK} />
    <ellipse
      cx={40}
      cy={-78}
      rx={16}
      ry={52}
      fill={LIME}
      transform="rotate(24 40 -78)"
    />
    <path
      d="M-118 -8 C-118 -62 -48 -72 0 -36 C48 -72 118 -62 118 -8 C118 46 54 64 0 30 C-54 64 -118 46 -118 -8 Z"
      fill={YELLOW}
      stroke="white"
      strokeWidth={6}
    />
    <ellipse
      cx={-50}
      cy={-6}
      rx={30}
      ry={18}
      style={{ fill: 'var(--poster-primary-deep)' }}
      transform="rotate(10 -50 -6)"
    />
    <ellipse
      cx={50}
      cy={-6}
      rx={30}
      ry={18}
      style={{ fill: 'var(--poster-primary-deep)' }}
      transform="rotate(-10 50 -6)"
    />
    <circle cx={0} cy={-34} r={9} fill={PINK} />
  </g>
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const CarnivalDecorations = ({ width, height }: ArtSize) => {
  // Kept to the edges, so the dots never crowd the logo and the title
  const confetti = scatter(90, { width, height }, 1200).filter(
    ({ x, y }) => x < 150 || x > width - 150 || y > height - 230
  )

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {confetti.map(({ x, y, size }, index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={5 + size * 9}
          fill={COLORS[index % COLORS.length]}
          fillOpacity={0.85}
        />
      ))}
      <Streamer
        x1={width + 20}
        y1={20}
        x2={width - 330}
        y2={250}
        color={YELLOW}
        curls={5}
      />
      <Streamer
        x1={width - 40}
        y1={-20}
        x2={width - 160}
        y2={330}
        color={CYAN}
        curls={5}
      />
      <Streamer
        x1={-20}
        y1={height - 60}
        x2={300}
        y2={height + 20}
        color={PINK}
        curls={4}
      />
      <Streamer
        x1={width + 20}
        y1={height - 120}
        x2={width - 280}
        y2={height + 20}
        color={LIME}
        curls={4}
      />
      <Mask x={160} y={190} rotate={-14} />
    </svg>
  )
}
