import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import { TRACKS_DIRECTORY_NAME } from '@/constants/track'

import { dataDirectory } from './data-directory'

export const tracksDirectory = path.join(dataDirectory, TRACKS_DIRECTORY_NAME)

type TrackDirectories = { tracks?: string }

const TEMPORARY_PREFIX = '.tmp-'

// File names come from the track's id, but one read back from the database must still never
// reach a file outside the tracks folder
export const getTrackPath = (
  fileName: string,
  { tracks = tracksDirectory }: TrackDirectories = {}
) => {
  if (path.basename(fileName) !== fileName || fileName.startsWith('.')) {
    throw new Error(`Invalid track file name: ${fileName}`)
  }
  return path.join(tracks, fileName)
}

export class FileTooLargeError extends Error {}

// Streams the upload to a temporary file, so a large track is never held in memory, and stops
// once it passes the limit
export const writeTemporaryTrack = async (
  body: AsyncIterable<Uint8Array>,
  maxBytes: number,
  { tracks = tracksDirectory }: TrackDirectories = {}
) => {
  await mkdir(tracks, { recursive: true })
  const file = path.join(tracks, `${TEMPORARY_PREFIX}${randomUUID()}`)
  let size = 0
  const limit = new Transform({
    transform: (chunk: Buffer, _encoding, callback) => {
      size += chunk.length
      if (size > maxBytes) callback(new FileTooLargeError())
      else callback(null, chunk)
    }
  })
  try {
    await pipeline(Readable.from(body), limit, createWriteStream(file))
  } catch (error) {
    await rm(file, { force: true })
    throw error
  }
  return { file, size }
}

export const moveTemporaryTrack = (
  temporary: string,
  fileName: string,
  options: TrackDirectories = {}
) => rename(temporary, getTrackPath(fileName, options))

export const removeFile = (file: string) => rm(file, { force: true })

export const readTrackFile = (
  fileName: string,
  options: TrackDirectories = {}
) => readFile(getTrackPath(fileName, options))

export const deleteTrackFile = (
  fileName: string,
  options: TrackDirectories = {}
) => rm(getTrackPath(fileName, options), { force: true })

// An upload interrupted by a restart leaves its temporary file behind
export const removeTemporaryTracks = async ({
  tracks = tracksDirectory
}: TrackDirectories = {}) => {
  let entries: string[]
  try {
    entries = await readdir(tracks)
  } catch {
    return
  }
  await Promise.all(
    entries
      .filter((entry) => entry.startsWith(TEMPORARY_PREFIX))
      .map((entry) => rm(path.join(tracks, entry), { force: true }))
  )
}
