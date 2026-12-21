// @vitest-environment node
import { execFile } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { describe, expect, onTestFinished, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'

import { trackModel } from './model'

const run = promisify(execFile)

const setup = async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'track-'))
  const sqlite = new Database(':memory:')
  onTestFinished(async () => {
    sqlite.close()
    await rm(directory, { recursive: true, force: true })
  })
  const database = drizzle({ client: sqlite, relations })
  migrate(database, { migrationsFolder })
  return { database, directory, tracks: path.join(directory, 'tracks') }
}

// A sine tone, so the tests need no audio fixture in git
const createTone = async (directory: string, seconds: number) => {
  const file = path.join(directory, `tone-${seconds}.mp3`)
  await run('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `sine=frequency=440:duration=${seconds}`,
    file
  ])
  return file
}

const streamOf = async function* (file: string) {
  yield new Uint8Array(await readFile(file))
}

// ffmpeg runs for real, which takes seconds on a loaded machine
describe('trackModel.upload', { timeout: 30_000 }, () => {
  test('stores the file with its duration and the default intro', async () => {
    const { database, directory, tracks } = await setup()
    const file = await createTone(directory, 40)

    const track = await trackModel.upload(
      database,
      { fileName: 'Faixa da loja.mp3', body: streamOf(file) },
      { tracks }
    )

    expect(track).toMatchObject({ name: 'Faixa da loja', introMs: 9000 })
    expect(track.durationMs).toBeGreaterThan(39_000)
    expect(track.durationMs).toBeLessThan(41_000)
    expect(await readdir(tracks)).toEqual([track.fileName])
    expect(trackModel.list(database)).toEqual([track])
  })

  test('refuses a file that is not audio, leaving nothing behind', async () => {
    const { database, tracks } = await setup()
    const body = (async function* () {
      yield new TextEncoder().encode('not audio')
    })()

    await expect(
      trackModel.upload(database, { fileName: 'falsa.mp3', body }, { tracks })
    ).rejects.toThrow(AppError)
    expect(await readdir(tracks)).toEqual([])
    expect(trackModel.list(database)).toEqual([])
  })

  test('refuses another extension and a track too short', async () => {
    const { database, directory, tracks } = await setup()
    const file = await createTone(directory, 10)

    await expect(
      trackModel.upload(
        database,
        { fileName: 'faixa.exe', body: streamOf(file) },
        { tracks }
      )
    ).rejects.toThrow('Envie um arquivo MP3')
    await expect(
      trackModel.upload(
        database,
        { fileName: 'faixa.mp3', body: streamOf(file) },
        { tracks }
      )
    ).rejects.toThrow('pelo menos 30 segundos')
  })
})

describe('trackModel.update', () => {
  test('keeps room for the voice after the intro', async () => {
    const { database, directory, tracks } = await setup()
    const track = await trackModel.upload(
      database,
      {
        fileName: 'faixa.mp3',
        body: streamOf(await createTone(directory, 40))
      },
      { tracks }
    )

    expect(
      trackModel.update(database, { id: track.id, name: 'Nova', introMs: 5000 })
    ).toMatchObject({ name: 'Nova', introMs: 5000 })
    expect(() =>
      trackModel.update(database, {
        id: track.id,
        name: 'Nova',
        introMs: 20_000
      })
    ).toThrow('30 segundos')
  })
})
