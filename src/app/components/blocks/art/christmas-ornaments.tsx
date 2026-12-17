import { useId } from 'react'

// Tailwind's yellow-400, amber-500, red-600, green-800 and green-900
export const GOLD = 'oklch(85.2% 0.199 91.936)'
export const GOLD_DARK = 'oklch(76.9% 0.188 70.08)'
export const RED = 'oklch(57.7% 0.245 27.325)'
export const PINE = 'oklch(44.8% 0.119 151.328)'
export const PINE_DARK = 'oklch(39.3% 0.095 152.535)'

const Needles = ({
  x1,
  y1,
  x2,
  y2,
  length,
  count
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  length: number
  count: number
}) => {
  const angle = Math.atan2(y2 - y1, x2 - x1)
  return (
    <>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={PINE_DARK}
        strokeWidth={6}
        strokeLinecap="round"
      />
      {Array.from({ length: count }, (_, index) => {
        const t = (index + 1) / (count + 1)
        const x = x1 + (x2 - x1) * t
        const y = y1 + (y2 - y1) * t
        const size = length * (1 - t * 0.45)
        return [-1, 1].map((side) => {
          const needle = angle + side * 0.95
          return (
            <line
              key={`${index}${side}`}
              x1={x}
              y1={y}
              x2={x + Math.cos(needle) * size}
              y2={y + Math.sin(needle) * size}
              stroke={index % 2 ? PINE : PINE_DARK}
              strokeWidth={5}
              strokeLinecap="round"
            />
          )
        })
      })}
    </>
  )
}

export const PineRope = ({
  width,
  y,
  length
}: {
  width: number
  y: number
  length: number
}) => {
  const count = Math.ceil(width / (length * 0.45))
  return (
    <g strokeLinecap="round">
      <line
        x1={0}
        y1={y}
        x2={width}
        y2={y}
        stroke={PINE_DARK}
        strokeWidth={6}
      />
      {Array.from({ length: count + 1 }, (_, index) => {
        const x = (index / count) * width
        return [-1, 1].map((side) => {
          const angle = Math.PI / 2 + side * (0.9 + (index % 3) * 0.15)
          return (
            <line
              key={`${index}${side}`}
              x1={x}
              y1={y}
              x2={x + Math.cos(angle) * length * side}
              y2={y + Math.sin(angle) * length * 0.7 * side}
              stroke={(index + (side > 0 ? 1 : 0)) % 2 ? PINE : PINE_DARK}
              strokeWidth={5}
            />
          )
        })
      })}
    </g>
  )
}

export const Bauble = ({
  x,
  y,
  radius,
  color,
  string
}: {
  x: number
  y: number
  radius: number
  color: string
  string: number
}) => (
  <g>
    <line
      x1={x}
      y1={y - string}
      x2={x}
      y2={y - radius}
      stroke={GOLD_DARK}
      strokeWidth={3}
    />
    <rect
      x={x - radius * 0.3}
      y={y - radius - 9}
      width={radius * 0.6}
      height={12}
      rx={3}
      fill={GOLD_DARK}
    />
    <circle cx={x} cy={y} r={radius} fill={color} />
    <circle
      cx={x - radius * 0.35}
      cy={y - radius * 0.35}
      r={radius * 0.28}
      fill="white"
      fillOpacity={0.45}
    />
  </g>
)

export const Snowflake = ({
  x,
  y,
  size
}: {
  x: number
  y: number
  size: number
}) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke="white"
    strokeOpacity={0.7}
    strokeWidth={Math.max(2, size / 10)}
    strokeLinecap="round"
  >
    {[0, 60, 120].map((rotation) => (
      <line
        key={rotation}
        x1={0}
        y1={-size}
        x2={0}
        y2={size}
        transform={`rotate(${rotation})`}
      />
    ))}
  </g>
)

export const Branch = ({ flip, width }: { flip: boolean; width: number }) => (
  <g transform={flip ? `translate(${width} 0) scale(-1 1)` : undefined}>
    <Needles x1={-20} y1={30} x2={330} y2={70} length={58} count={14} />
    <Needles x1={-20} y1={110} x2={230} y2={210} length={50} count={10} />
    <Needles x1={60} y1={-20} x2={190} y2={140} length={44} count={8} />
    <Bauble x={250} y={170} radius={30} color={RED} string={60} />
    <Bauble x={150} y={215} radius={24} color={GOLD} string={60} />
    <Bauble x={330} y={120} radius={20} color={GOLD} string={40} />
  </g>
)

const getLightY = (t: number, y: number) => y + Math.sin(t * Math.PI * 3) * 10

export const LightString = ({
  width,
  y = 22
}: {
  width: number
  y?: number
}) => {
  // The side preview and the full view may show the same art at once, so a gradient id is unique
  const glowId = useId()
  const lights = Array.from({ length: 13 }, (_, index) => {
    const t = (index + 0.5) / 13
    return {
      x: t * width,
      y: getLightY(t, y) + 18,
      color: [GOLD, RED, 'white'][index % 3]
    }
  })

  return (
    <>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor={GOLD} stopOpacity={0.7} />
          <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
      </defs>
      <path
        d={`M0 ${y} ${Array.from({ length: 27 }, (_, index) => {
          const t = index / 26
          return `L${t * width} ${getLightY(t, y)}`
        }).join(' ')}`}
        fill="none"
        stroke={PINE_DARK}
        strokeWidth={4}
      />
      {lights.map((light, index) => (
        <g key={index}>
          <circle cx={light.x} cy={light.y} r={26} fill={`url(#${glowId})`} />
          <rect
            x={light.x - 9}
            y={light.y - 14}
            width={18}
            height={28}
            rx={9}
            fill={light.color}
          />
        </g>
      ))}
    </>
  )
}
