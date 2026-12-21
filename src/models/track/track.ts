// A WAV of several minutes runs past 50 MB, while an MP3 of the same is a tenth of it
export const TRACK_MAX_MEGABYTES = 80

// Room for a short intro, one block and the end
export const TRACK_MIN_DURATION_MS = 30_000

// Where the store's voice came in on most weeks (#74)
export const DEFAULT_TRACK_INTRO_MS = 9000

export const trackFormats = [
  { extension: '.mp3', contentType: 'audio/mpeg' },
  { extension: '.wav', contentType: 'audio/wav' },
  { extension: '.ogg', contentType: 'audio/ogg' },
  { extension: '.m4a', contentType: 'audio/mp4' },
  { extension: '.flac', contentType: 'audio/flac' }
]

export const TRACK_ACCEPT = trackFormats
  .map(({ extension }) => extension)
  .join(',')

export const getTrackFormat = (fileName: string) => {
  const lower = fileName.toLowerCase()
  return trackFormats.find(({ extension }) => lower.endsWith(extension))
}

// The file's name, without its extension, until the store renames it
export const getTrackName = (fileName: string) => {
  const format = getTrackFormat(fileName)
  const base = format ? fileName.slice(0, -format.extension.length) : fileName
  return base.trim().slice(0, 100) || 'Trilha'
}

export type BackgroundTrack = {
  id: string
  name: string
  fileName: string
  durationMs: number
  introMs: number
}

// The intro leaves room for the end and a block, so a track never fits nothing
export const getMaxIntroMs = (durationMs: number) =>
  Math.max(0, durationMs - TRACK_MIN_DURATION_MS)

export const MISSING_AUDIO_TOOL_MESSAGE =
  'O app não encontrou o ffmpeg, que monta o comercial. Atualize o app para a versão mais recente.'

export type UploadTrackResponse =
  | { status: 'saved'; track: BackgroundTrack }
  | { status: 'error'; message: string }

// The store types seconds the Brazilian way, "9,5"
export const parseIntroSeconds = (text: string) => {
  const normalized = text.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(normalized)) return
  return Math.round(Number(normalized) * 1000)
}

export const formatIntroSeconds = (ms: number) =>
  (ms / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
