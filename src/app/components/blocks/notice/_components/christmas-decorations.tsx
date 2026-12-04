type Size = { width: number; height: number }

// Tailwind's yellow-400, amber-500, red-600, green-800 and green-900
const GOLD = 'oklch(85.2% 0.199 91.936)'
const GOLD_DARK = 'oklch(76.9% 0.188 70.08)'
const RED = 'oklch(57.7% 0.245 27.325)'
const PINE = 'oklch(44.8% 0.119 151.328)'
const PINE_DARK = 'oklch(39.3% 0.095 152.535)'

// A fixed sequence, so the preview and the PNG place every flake in the same spot
const pseudoRandom = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43_758.5453
  return value - Math.floor(value)
}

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

const Bauble = ({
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

const Snowflake = ({ x, y, size }: { x: number; y: number; size: number }) => (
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

const Branch = ({ flip, width }: { flip: boolean; width: number }) => (
  <g transform={flip ? `translate(${width} 0) scale(-1 1)` : undefined}>
    <Needles x1={-20} y1={30} x2={330} y2={70} length={58} count={14} />
    <Needles x1={-20} y1={110} x2={230} y2={210} length={50} count={10} />
    <Needles x1={60} y1={-20} x2={190} y2={140} length={44} count={8} />
    <Bauble x={250} y={170} radius={30} color={RED} string={60} />
    <Bauble x={150} y={215} radius={24} color={GOLD} string={60} />
    <Bauble x={330} y={120} radius={20} color={GOLD} string={40} />
  </g>
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const ChristmasDecorations = ({ width, height }: Size) => {
  const flakes = Array.from({ length: 34 }, (_, index) => ({
    x: pseudoRandom(index + 1) * width,
    y: pseudoRandom(index + 101) * height,
    size: 8 + pseudoRandom(index + 201) * 14
  }))
  const lights = Array.from({ length: 13 }, (_, index) => {
    const t = (index + 0.5) / 13
    return {
      x: t * width,
      y: 22 + Math.sin(t * Math.PI * 3) * 10 + 18,
      color: [GOLD, RED, 'white'][index % 3]
    }
  })

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      <defs>
        <radialGradient id="notice-light-glow">
          <stop offset="0%" stopColor={GOLD} stopOpacity={0.7} />
          <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
        </radialGradient>
      </defs>
      {flakes.map((flake, index) => (
        <Snowflake key={index} {...flake} />
      ))}
      <path
        d={`M0 22 ${Array.from({ length: 27 }, (_, index) => {
          const t = index / 26
          return `L${t * width} ${22 + Math.sin(t * Math.PI * 3) * 10}`
        }).join(' ')}`}
        fill="none"
        stroke={PINE_DARK}
        strokeWidth={4}
      />
      {lights.map((light, index) => (
        <g key={index}>
          <circle
            cx={light.x}
            cy={light.y}
            r={26}
            fill="url(#notice-light-glow)"
          />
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
