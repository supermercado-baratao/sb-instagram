// The time of a record's last save, in milliseconds, or null while it was never saved (#169)
export type SaveVersion = number | null

// A record removed meanwhile (a restored backup without it) has nothing to overwrite
export const isStaleVersion = (saved: SaveVersion, expected: SaveVersion) =>
  saved !== null && saved !== expected

// Never the same version twice, even for two saves within one millisecond or a clock set back
export const getNextVersion = (saved: SaveVersion, now: number) =>
  Math.max(now, (saved ?? 0) + 1)
