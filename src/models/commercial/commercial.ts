// What the store did by hand in Audacity (#74): the music plays whole, the voice comes in at the
// track's intro, the blocks are spread with equal gaps, and the last seconds are music alone
export const COMMERCIAL_END_MS = 20_000
export const COMMERCIAL_MIN_GAP_MS = 5000
export const COMMERCIAL_LEVELS = { aloneDb: 2, underDb: -10 }
// Audacity cut the level at once; a short ramp avoids the click
export const COMMERCIAL_RAMP_MS = 300

export const MISSING_TRACK_MESSAGE =
  'Envie uma trilha de fundo em Configurações → Locução para montar o comercial.'

export type CommercialTrack = {
  id: string
  durationMs: number
  introMs: number
}

export type CommercialPlan =
  | { status: 'ready'; trackId: string; startsMs: number[] }
  | { status: 'too-long'; voiceMs: number; longestTrackMs: number }

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0)

// The shortest room a track needs for these blocks
export const getRequiredTrackMs = (
  track: Pick<CommercialTrack, 'introMs'>,
  voiceDurationsMs: number[]
) =>
  track.introMs +
  sum(voiceDurationsMs) +
  Math.max(0, voiceDurationsMs.length - 1) * COMMERCIAL_MIN_GAP_MS +
  COMMERCIAL_END_MS

// The shortest track that fits, so the long one only plays for a long script
export const planCommercial = (
  tracks: CommercialTrack[],
  voiceDurationsMs: number[]
): CommercialPlan => {
  const track = tracks
    .toSorted((first, second) => first.durationMs - second.durationMs)
    .find(
      (candidate) =>
        getRequiredTrackMs(candidate, voiceDurationsMs) <= candidate.durationMs
    )
  if (!track) {
    return {
      status: 'too-long',
      voiceMs: sum(voiceDurationsMs),
      longestTrackMs: Math.max(0, ...tracks.map(({ durationMs }) => durationMs))
    }
  }
  const spare =
    track.durationMs - track.introMs - COMMERCIAL_END_MS - sum(voiceDurationsMs)
  const gapMs =
    voiceDurationsMs.length > 1 ? spare / (voiceDurationsMs.length - 1) : 0
  let next = track.introMs
  const startsMs = voiceDurationsMs.map((duration) => {
    const start = next
    next += duration + gapMs
    return Math.round(start)
  })
  return { status: 'ready', trackId: track.id, startsMs }
}

// "4:39", the way a player shows it
export const formatAudioDuration = (ms: number) => {
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
