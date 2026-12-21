// @vitest-environment node
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { describe, expect, onTestFinished, test } from 'vitest'

import { probeAudioDuration } from '@/infra/audio'
import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { generations } from '@/infra/database/schema'
import { generationModel } from '@/models/generation/model'
import {
  getVoiceAudioFileName,
  isVoiceCommercialOutdated,
  type VoiceAudio
} from '@/models/generation/voice-audio'
import type { RadioScript } from '@/models/radio-ad/radio-script'
import { trackModel } from '@/models/track/model'

import { commercialModel } from './model'

const run = promisify(execFile)

const script: RadioScript = {
  version: 3,
  script: 'Primeira\n\nSegunda',
  blocks: [
    { pageNumber: 1, text: 'Primeira' },
    { pageNumber: 2, text: 'Segunda' }
  ],
  list: []
}

const tone = async (file: string, seconds: number, frequency = 440) => {
  await run('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    `sine=frequency=${frequency}:duration=${seconds}`,
    file
  ])
}

const audio = (block: number, createdAt = 1): VoiceAudio => ({
  block,
  voiceId: 'voice-ana',
  voiceName: 'Ana',
  modelId: 'eleven_v3',
  createdAt
})

const setup = async ({ recorded = [1, 2] } = {}) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'commercial-'))
  const sqlite = new Database(':memory:')
  onTestFinished(async () => {
    sqlite.close()
    await rm(directory, { recursive: true, force: true })
  })
  const database = drizzle({ client: sqlite, relations })
  migrate(database, { migrationsFolder })
  const { id } = database
    .insert(generations)
    .values({
      number: 1,
      offerExport: '{}',
      pageCount: 2,
      radioScript: script,
      voiceAudios: recorded.map((block) => audio(block))
    })
    .returning({ id: generations.id })
    .get()
  const folder = path.join(directory, String(id))
  await mkdir(folder)
  for (const block of recorded) {
    await tone(path.join(folder, getVoiceAudioFileName(block)), 4, 660)
  }
  const tracks = path.join(directory, 'tracks')
  const options = { directory, tracks }
  return { database, id, folder, options, directory }
}

const uploadTrack = async (
  { database, directory, options }: Awaited<ReturnType<typeof setup>>,
  seconds: number,
  name: string
) => {
  const file = path.join(directory, `${name}.mp3`)
  await tone(file, seconds)
  const body = (async function* () {
    yield new Uint8Array(await readFile(file))
  })()
  return trackModel.upload(database, { fileName: `${name}.mp3`, body }, options)
}

// ffmpeg runs for real, which takes seconds on a loaded machine
describe('commercialModel.assemble', { timeout: 30_000 }, () => {
  test('mixes the blocks over the shortest track that fits', async () => {
    const context = await setup()
    const { database, id, folder, options } = context
    await uploadTrack(context, 120, 'Longa')
    await uploadTrack(context, 45, 'Curta')

    const commercial = await commercialModel.assemble(
      database,
      { generationId: id },
      options
    )

    expect(commercial).toMatchObject({
      trackName: 'Curta',
      audios: [
        { block: 1, createdAt: 1 },
        { block: 2, createdAt: 1 }
      ]
    })
    const duration = await probeAudioDuration(
      path.join(folder, 'comercial.mp3')
    )
    expect(duration).toBeGreaterThan(44_500)
    expect(duration).toBeLessThan(45_500)
    // Only the commercial is left beside the blocks
    const files = await readdir(folder)
    expect(
      files.toSorted((first, second) => first.localeCompare(second))
    ).toEqual(['comercial.mp3', 'locucao-arte-1.mp3', 'locucao-arte-2.mp3'])
    const generation = generationModel.findById(database, id)!
    expect(generation.voiceCommercial).toEqual(commercial)
    expect(isVoiceCommercialOutdated(generation)).toBe(false)
  })

  test('asks for every audio and a track first', async () => {
    const partial = await setup({ recorded: [1] })
    await uploadTrack(partial, 40, 'Curta')
    await expect(
      commercialModel.assemble(
        partial.database,
        { generationId: partial.id },
        partial.options
      )
    ).rejects.toThrow('Gere todos os áudios')

    const withoutTrack = await setup()
    await expect(
      commercialModel.assemble(
        withoutTrack.database,
        { generationId: withoutTrack.id },
        withoutTrack.options
      )
    ).rejects.toThrow('Envie uma trilha')
  })

  test('says when the voice fits no track', async () => {
    const context = await setup()
    // 9 s intro + 8 s of voice + 5 s gap + 20 s end
    await uploadTrack(context, 35, 'Curta')

    await expect(
      commercialModel.assemble(
        context.database,
        { generationId: context.id },
        context.options
      )
    ).rejects.toThrow('não cabe em nenhuma trilha')
    const files = await readdir(context.folder)
    expect(
      files.toSorted((first, second) => first.localeCompare(second))
    ).toEqual(['locucao-arte-1.mp3', 'locucao-arte-2.mp3'])
  })
})
