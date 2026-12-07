export type ArtSize = { width: number; height: number }

// A fixed sequence, so the preview and the PNG place every ornament in the same spot
export const pseudoRandom = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43_758.5453
  return value - Math.floor(value)
}

export const scatter = (count: number, { width, height }: ArtSize, seed = 0) =>
  Array.from({ length: count }, (_, index) => ({
    x: pseudoRandom(seed + index + 1) * width,
    y: pseudoRandom(seed + index + 101) * height,
    size: pseudoRandom(seed + index + 201),
    turn: pseudoRandom(seed + index + 301) * 360
  }))
