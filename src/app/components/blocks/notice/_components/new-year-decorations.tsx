import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'

// Tailwind's yellow-300, amber-400, pink-400 and sky-300
const GOLD = 'oklch(90.5% 0.182 98.111)'
const AMBER = 'oklch(82.8% 0.189 84.429)'
const PINK = 'oklch(71.8% 0.202 349.761)'
const SKY = 'oklch(82.8% 0.111 230.318)'

const Firework = ({
  x,
  y,
  radius,
  color,
  rays = 16
}: {
  x: number
  y: number
  radius: number
  color: string
  rays?: number
}) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: rays }, (_, index) => {
      const angle = (index / rays) * Math.PI * 2
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const long = index % 2 === 0
      const end = radius * (long ? 1 : 0.72)
      return (
        <g key={index}>
          <line
            x1={cos * radius * 0.28}
            y1={sin * radius * 0.28}
            x2={cos * end}
            y2={sin * end}
            stroke={color}
            strokeWidth={long ? 6 : 4}
            strokeLinecap="round"
          />
          <circle
            cx={cos * (end + 14)}
            cy={sin * (end + 14)}
            r={long ? 6 : 4}
            fill={color}
          />
        </g>
      )
    })}
    <circle r={radius * 0.12} fill="white" fillOpacity={0.9} />
  </g>
)

const Star = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <path
    transform={`translate(${x} ${y})`}
    d={`M0 ${-size} Q0 0 ${size} 0 Q0 0 0 ${size} Q0 0 ${-size} 0 Q0 0 0 ${-size} Z`}
    fill="white"
    fillOpacity={0.85}
  />
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const NewYearDecorations = ({ width, height }: ArtSize) => {
  const stars = scatter(30, { width, height }, 400)
  const confetti = scatter(46, { width, height: 160 }, 900)
  const colors = [GOLD, AMBER, PINK, SKY, 'white']

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      <defs>
        <radialGradient id="notice-firework-glow">
          <stop offset="0%" stopColor={GOLD} stopOpacity={0.45} />
          <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
      </defs>
      {stars.map(({ x, y, size }, index) => (
        <Star key={index} x={x} y={y} size={5 + size * 12} />
      ))}
      <circle cx={150} cy={170} r={200} fill="url(#notice-firework-glow)" />
      <circle
        cx={width - 140}
        cy={150}
        r={180}
        fill="url(#notice-firework-glow)"
      />
      <Firework x={150} y={170} radius={120} color={GOLD} />
      <Firework x={width - 140} y={150} radius={100} color={PINK} />
      <Firework x={245} y={52} radius={52} color={SKY} rays={12} />
      <Firework
        x={width - 70}
        y={height * 0.62}
        radius={56}
        color={AMBER}
        rays={12}
      />
      {confetti.map(({ x, y, size, turn }, index) => (
        <rect
          key={index}
          x={x}
          y={height - 150 + y}
          width={10 + size * 10}
          height={22 + size * 12}
          rx={3}
          transform={`rotate(${turn} ${x} ${height - 150 + y})`}
          fill={colors[index % colors.length]}
        />
      ))}
    </svg>
  )
}
