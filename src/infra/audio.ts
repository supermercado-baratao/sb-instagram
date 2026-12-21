import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

// Installed in the image (Dockerfile); locally it comes from the system
const FFMPEG = process.env.FFMPEG_PATH ?? 'ffmpeg'
const FFPROBE = process.env.FFPROBE_PATH ?? 'ffprobe'

const PROBE_TIMEOUT_MS = 15_000
// A commercial of several minutes mixes in a few seconds, so this only stops a stuck process
const MIX_TIMEOUT_MS = 180_000

export class AudioToolError extends Error {
  constructor(
    message: string,
    readonly missing: boolean,
    options?: ErrorOptions
  ) {
    super(message, options)
  }
}

const isMissingTool = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT'

const toAudioToolError = (tool: string, error: unknown) =>
  new AudioToolError(`${tool} failed`, isMissingTool(error), { cause: error })

// Undefined for a file with no audio ffprobe can read
export const probeAudioDuration = async (
  file: string
): Promise<number | undefined> => {
  let stdout: string
  try {
    ;({ stdout } = await run(
      FFPROBE,
      [
        '-v',
        'error',
        '-select_streams',
        'a:0',
        '-show_entries',
        'stream=codec_type:format=duration',
        '-of',
        'json',
        file
      ],
      { timeout: PROBE_TIMEOUT_MS }
    ))
  } catch (error) {
    if (isMissingTool(error)) throw toAudioToolError('ffprobe', error)
    return
  }
  const answer = JSON.parse(stdout) as {
    streams?: { codec_type?: string }[]
    format?: { duration?: string }
  }
  const seconds = Number(answer.format?.duration)
  return answer.streams?.[0]?.codec_type === 'audio' &&
    Number.isFinite(seconds) &&
    seconds > 0
    ? Math.round(seconds * 1000)
    : undefined
}

export type MixVoice = { file: string; startMs: number; durationMs: number }

export type MixPlan = {
  background: string
  voices: MixVoice[]
  // The background's level alone and under a voice, in dB
  aloneDb: number
  underDb: number
  rampMs: number
}

const seconds = (ms: number) => (ms / 1000).toFixed(3)

// The music follows a level in dB that goes down under each voice, ramping just before it starts
// and just after it ends, so the voice never sits on the louder music. Gaps are far longer than
// two ramps, so the ducks never overlap and can be added up
export const getBackgroundVolume = ({
  voices,
  aloneDb,
  underDb,
  rampMs
}: Omit<MixPlan, 'background'>) => {
  const ramp = seconds(rampMs)
  const ducks = voices.map(({ startMs, durationMs }) => {
    const down = seconds(startMs - rampMs)
    const up = seconds(startMs + durationMs + rampMs)
    return `min(clip((t-${down})/${ramp},0,1),clip((${up}-t)/${ramp},0,1))`
  })
  const duck = ducks.length > 0 ? ducks.join('+') : '0'
  return `pow(10,(${aloneDb}+(${underDb - aloneDb})*(${duck}))/20)`
}

const STEREO = 'aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo'

export const getMixFilter = (plan: Omit<MixPlan, 'background'>) => {
  const voices = plan.voices.map(
    ({ startMs }, index) =>
      `[${index + 1}:a]${STEREO},adelay=delays=${Math.round(startMs)}:all=1[v${index}]`
  )
  const inputs = plan.voices.map((_, index) => `[v${index}]`).join('')
  return [
    // Short frames, so the volume follows the ramps in small steps
    `[0:a]${STEREO},asetnsamples=n=256:p=0,volume=eval=frame:volume='${getBackgroundVolume(plan)}'[music]`,
    ...voices,
    // The music sets the length; the limiter only keeps the +2 dB music from clipping
    `[music]${inputs}amix=inputs=${plan.voices.length + 1}:duration=first:normalize=0,alimiter=limit=0.97:level=0[out]`
  ].join(';')
}

export const mixAudio = async (plan: MixPlan, output: string) => {
  try {
    await run(
      FFMPEG,
      [
        '-v',
        'error',
        '-y',
        '-i',
        plan.background,
        ...plan.voices.flatMap(({ file }) => ['-i', file]),
        '-filter_complex',
        getMixFilter(plan),
        '-map',
        '[out]',
        '-map_metadata',
        '-1',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '192k',
        '-f',
        'mp3',
        output
      ],
      { timeout: MIX_TIMEOUT_MS, maxBuffer: 10 * 1024 * 1024 }
    )
  } catch (error) {
    throw toAudioToolError('ffmpeg', error)
  }
}
