import {
  type ArtSize,
  scatter
} from '@/app/components/blocks/art/decoration-helpers'

// Tailwind's yellow-400, blue-800 and green-800
const YELLOW = 'oklch(85.2% 0.199 91.936)'
const BLUE = 'oklch(42.4% 0.199 265.638)'
const GREEN = 'oklch(44.8% 0.119 151.328)'

const starPath = (size: number) =>
  Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 ? size * 0.42 : size
    const angle = (index / 10) * Math.PI * 2 - Math.PI / 2
    return `${Math.cos(angle) * radius} ${Math.sin(angle) * radius}`
  }).join(' L')

const Star = ({
  x,
  y,
  size,
  color,
  opacity = 1
}: {
  x: number
  y: number
  size: number
  color: string
  opacity?: number
}) => (
  <path
    transform={`translate(${x} ${y})`}
    d={`M${starPath(size)} Z`}
    fill={color}
    fillOpacity={opacity}
  />
)

const Calendar = ({
  x,
  y,
  rotate
}: {
  x: number
  y: number
  rotate: number
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <rect x={-90} y={-80} width={180} height={170} rx={22} fill="white" />
    <path
      d="M-90 -58 Q-90 -80 -68 -80 L68 -80 Q90 -80 90 -58 L90 -30 L-90 -30 Z"
      fill={BLUE}
    />
    {[-45, 45].map((ringX) => (
      <rect
        key={ringX}
        x={ringX - 9}
        y={-102}
        width={18}
        height={44}
        rx={9}
        fill={GREEN}
      />
    ))}
    {[0, 1, 2].flatMap((row) =>
      [0, 1, 2, 3].map((column) => (
        <rect
          key={`${row}${column}`}
          x={-66 + column * 36}
          y={-14 + row * 32}
          width={24}
          height={20}
          rx={5}
          fill={GREEN}
          fillOpacity={0.25}
        />
      ))
    )}
    <Star x={34} y={34} size={30} color={YELLOW} />
  </g>
)

// Ornaments drawn in SVG, so the theme needs no image file and scales with the art
export const HolidayDecorations = ({ width, height }: ArtSize) => {
  // Kept to the edges, so the stars never crowd the logo and the title
  const stars = scatter(50, { width, height }, 2400).filter(
    ({ x, y }) => x < 120 || x > width - 120 || y > height - 200
  )

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {stars.map(({ x, y, size }, index) => (
        <Star
          key={index}
          x={x}
          y={y}
          size={8 + size * 14}
          color={index % 3 ? 'white' : YELLOW}
          opacity={0.75}
        />
      ))}
      <g>
        <path d="M0 0 L330 0 L0 330 Z" fill={YELLOW} />
        <path d="M0 0 L230 0 L0 230 Z" fill={BLUE} />
        <Star x={62} y={62} size={34} color="white" />
      </g>
      <path
        d={`M${width} ${height} L${width - 300} ${height} L${width} ${height - 300} Z`}
        fill={YELLOW}
      />
      <path
        d={`M${width} ${height} L${width - 200} ${height} L${width} ${height - 200} Z`}
        fill={BLUE}
      />
      <Calendar x={width - 150} y={170} rotate={10} />
    </svg>
  )
}
