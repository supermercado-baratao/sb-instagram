import 'server-only'

import { randomUUID } from 'node:crypto'

import { AudioToolError, probeAudioDuration } from '@/infra/audio'
import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  deleteTrackFile,
  FileTooLargeError,
  getTrackPath,
  moveTemporaryTrack,
  readTrackFile,
  removeFile,
  removeTemporaryTracks,
  writeTemporaryTrack
} from '@/infra/track-file'
import { trackRepo } from '@/repositories/track-repo'

import { trackIdSchema, trackUpdateSchema } from './schema'
import {
  type BackgroundTrack,
  DEFAULT_TRACK_INTRO_MS,
  getMaxIntroMs,
  getTrackFormat,
  getTrackName,
  MISSING_AUDIO_TOOL_MESSAGE,
  TRACK_MAX_MEGABYTES,
  TRACK_MIN_DURATION_MS
} from './track'

type TrackOptions = { tracks?: string }

const INVALID_TRACK =
  'Não foi possível ler a trilha. Envie um arquivo MP3, WAV, OGG, M4A ou FLAC.'

const NOT_FOUND = 'Trilha não encontrada. Recarregue a página.'

const list = (database: Database): BackgroundTrack[] =>
  trackRepo
    .list(database)
    .flatMap(({ id, name, fileName, durationMs, introMs }) =>
      trackIdSchema.safeParse(id).success
        ? [{ id, name, fileName, durationMs, introMs }]
        : []
    )

const probe = async (file: string) => {
  try {
    return await probeAudioDuration(file)
  } catch (error) {
    if (error instanceof AudioToolError && error.missing) {
      throw new AppError(MISSING_AUDIO_TOOL_MESSAGE, { cause: error })
    }
    throw error
  }
}

const upload = async (
  database: Database,
  { fileName, body }: { fileName: unknown; body: AsyncIterable<Uint8Array> },
  options: TrackOptions = {}
): Promise<BackgroundTrack> => {
  const format = typeof fileName === 'string' && getTrackFormat(fileName)
  if (typeof fileName !== 'string' || !format) throw new AppError(INVALID_TRACK)

  let temporary: { file: string; size: number }
  try {
    temporary = await writeTemporaryTrack(
      body,
      TRACK_MAX_MEGABYTES * 1024 * 1024,
      options
    )
  } catch (error) {
    if (error instanceof FileTooLargeError) {
      throw new AppError(
        `A trilha precisa ter no máximo ${TRACK_MAX_MEGABYTES} MB.`
      )
    }
    throw error
  }

  try {
    if (temporary.size === 0) throw new AppError('Escolha um arquivo de áudio.')
    const durationMs = await probe(temporary.file)
    if (durationMs === undefined) throw new AppError(INVALID_TRACK)
    if (durationMs < TRACK_MIN_DURATION_MS) {
      throw new AppError(
        `A trilha precisa ter pelo menos ${TRACK_MIN_DURATION_MS / 1000} segundos.`
      )
    }
    const id = randomUUID()
    const track: BackgroundTrack = {
      id,
      name: getTrackName(fileName),
      fileName: `${id}${format.extension}`,
      durationMs,
      introMs: Math.min(DEFAULT_TRACK_INTRO_MS, getMaxIntroMs(durationMs))
    }
    await moveTemporaryTrack(temporary.file, track.fileName, options)
    try {
      trackRepo.insert(database, track)
    } catch (error) {
      await deleteTrackFile(track.fileName, options)
      throw error
    }
    return track
  } finally {
    await removeFile(temporary.file)
  }
}

const findRow = (database: Database, id: unknown) => {
  const parsed = trackIdSchema.safeParse(id)
  return parsed.success ? trackRepo.findById(database, parsed.data) : undefined
}

const update = (database: Database, input: unknown): BackgroundTrack => {
  const { id, name, introMs } = trackUpdateSchema.parse(input)
  const row = findRow(database, id)
  if (!row) throw new AppError(NOT_FOUND)
  if (introMs > getMaxIntroMs(row.durationMs)) {
    throw new AppError(
      'O início da voz precisa deixar pelo menos 30 segundos de trilha depois dele.'
    )
  }
  trackRepo.update(database, id, { name, introMs })
  return { ...row, name, introMs }
}

// A commercial already mixed keeps its file and the track's name
const remove = async (
  database: Database,
  id: unknown,
  options: TrackOptions = {}
) => {
  const row = findRow(database, id)
  if (!row) throw new AppError(NOT_FOUND)
  trackRepo.remove(database, row.id)
  await deleteTrackFile(row.fileName, options)
}

const readFile = async (
  database: Database,
  id: unknown,
  options: TrackOptions = {}
) => {
  const row = findRow(database, id)
  const format = row && getTrackFormat(row.fileName)
  if (!row || !format) return
  try {
    return {
      file: await readTrackFile(row.fileName, options),
      contentType: format.contentType
    }
  } catch {
    return
  }
}

const getPath = (track: BackgroundTrack, options: TrackOptions = {}) =>
  getTrackPath(track.fileName, options)

const removeUnfinished = (options: TrackOptions = {}) =>
  removeTemporaryTracks(options)

export const trackModel = {
  list,
  upload,
  update,
  remove,
  readFile,
  getPath,
  removeUnfinished
}
