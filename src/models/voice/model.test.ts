// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { unzipSync } from 'fflate'
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { generations } from '@/infra/database/schema'
import { generationModel } from '@/models/generation/model'
import type { RadioScript } from '@/models/radio-ad/radio-script'

import { voiceModel } from './model'

const ana = { id: 'voice-ana', name: 'Ana' }

const script: RadioScript = {
  version: 3,
  script: 'Primeira\n\nSegunda',
  blocks: [
    { pageNumber: 1, text: 'Primeira' },
    { pageNumber: 3, text: 'Segunda' }
  ],
  list: []
}

const setup = async (radioScript: RadioScript = script) => {
  const database = drizzle({ client: new Database(':memory:'), relations })
  migrate(database, { migrationsFolder })
  const { id } = database
    .insert(generations)
    .values({ number: 1, offerExport: '{}', pageCount: 3, radioScript })
    .returning({ id: generations.id })
    .get()
  const directory = await mkdtemp(path.join(tmpdir(), 'voice-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  await mkdir(path.join(directory, String(id)))
  return { database, id, directory }
}

const saveKey = (database: Awaited<ReturnType<typeof setup>>['database']) =>
  voiceModel.save(database, {
    apiKey: 'secret',
    voice: ana,
    modelId: 'eleven_v3'
  })

const models = [
  {
    model_id: 'eleven_v3',
    name: 'Eleven v3',
    can_do_text_to_speech: true,
    maximum_text_length_per_request: 10
  },
  {
    model_id: 'eleven_sts',
    name: 'Voice changer',
    can_do_text_to_speech: false
  }
]

// Answers the speech with the text it was asked to speak
const stubService = (speech?: () => Response | Promise<Response>) => {
  const fetchMock = vi.fn(async (input: URL, init?: RequestInit) => {
    if (input.pathname === '/v1/models') return Response.json(models)
    if (input.pathname === '/v2/voices') {
      return input.searchParams.get('next_page_token')
        ? Response.json({
            voices: [{ voice_id: 'voice-ana', name: 'Ana' }],
            has_more: false
          })
        : Response.json({
            voices: [{ voice_id: 'voice-bia', name: 'Bia', preview_url: 'x' }],
            has_more: true,
            next_page_token: 'next'
          })
    }
    if (speech) return speech()
    const { text } = JSON.parse(String(init?.body)) as { text: string }
    return new Response(text)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const countSpeeches = (fetchMock: ReturnType<typeof stubService>) =>
  fetchMock.mock.calls.filter(([url]) => url.pathname.includes('speech')).length

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('settings', () => {
  test('starts on v3 without a key, and never returns the saved one', async () => {
    const { database } = await setup()
    expect(voiceModel.findSettings(database)).toEqual({
      voice: null,
      modelId: 'eleven_v3',
      hasApiKey: false
    })

    expect(saveKey(database)).toEqual({
      voice: ana,
      modelId: 'eleven_v3',
      hasApiKey: true
    })
  })

  test('keeps the saved key when the form leaves it blank, until it is removed', async () => {
    const { database } = await setup()
    saveKey(database)
    const blank = { apiKey: '', voice: null, modelId: 'eleven_v4' }

    expect(voiceModel.save(database, blank).hasApiKey).toBe(true)
    expect(
      voiceModel.save(database, { ...blank, removeApiKey: true }).hasApiKey
    ).toBe(false)
  })
})

describe('listOptions', () => {
  test('joins every page of voices and leaves out the models that don’t speak', async () => {
    const { database } = await setup()
    stubService()

    const options = await voiceModel.listOptions(database, { apiKey: 'typed' })

    expect(options.voices.map(({ name }) => name)).toEqual(['Ana', 'Bia'])
    expect(options.models).toEqual([
      { id: 'eleven_v3', name: 'Eleven v3', maxCharacters: 10 }
    ])
  })
})

describe('generate', () => {
  test('records one block, and recording it again replaces only its audio', async () => {
    const { database, id, directory } = await setup()
    saveKey(database)
    stubService()
    const record = (block: number, voice = ana) =>
      voiceModel.generate(
        database,
        { generationId: id, block, voice, modelId: 'eleven_v3' },
        { directory }
      )

    await record(3)
    await record(1)
    await record(3, { id: 'voice-bia', name: 'Bia' })

    const generation = generationModel.findById(database, id)
    expect(
      generation?.voiceAudios.map(({ block, voiceName }) => [block, voiceName])
    ).toEqual([
      [1, 'Ana'],
      [3, 'Bia']
    ])
    const file = path.join(directory, String(id), 'locucao-arte-3.mp3')
    expect(await readFile(file, 'utf8')).toBe('Segunda')
    const zip =
      generation &&
      (await generationModel.createVoiceArchive(generation, { directory }))
    const files = unzipSync(zip ?? new Uint8Array())
    expect(Object.keys(files)).toEqual([
      'locucao-arte-1.mp3',
      'locucao-arte-3.mp3'
    ])
  })

  test('speaks the text the store edited (#188)', async () => {
    const { database, id, directory } = await setup()
    saveKey(database)
    stubService()
    generationModel.saveScriptEdit(database, {
      generationId: id,
      block: 3,
      text: 'Editada'
    })

    await voiceModel.generate(
      database,
      { generationId: id, block: 3, voice: ana, modelId: 'eleven_v3' },
      { directory }
    )

    const file = path.join(directory, String(id), 'locucao-arte-3.mp3')
    expect(await readFile(file, 'utf8')).toBe('Editada')
  })

  test('takes the whole script of a generation recorded before the blocks, within the limit', async () => {
    const { database, id, directory } = await setup({
      version: 3,
      script: 'Longo demais para o modelo',
      list: []
    })
    saveKey(database)
    const fetchMock = stubService()

    await expect(
      voiceModel.generate(
        database,
        { generationId: id, block: 0, voice: ana, modelId: 'eleven_v3' },
        { directory }
      )
    ).rejects.toThrow('O texto tem 26 caracteres, e o modelo aceita até 10.')
    expect(countSpeeches(fetchMock)).toBe(0)
  })

  test('never records the same block twice at once', async () => {
    const { database, id, directory } = await setup()
    saveKey(database)
    const fetchMock = stubService()
    const input = {
      generationId: id,
      block: 1,
      voice: ana,
      modelId: 'eleven_v3'
    }

    const first = voiceModel.generate(database, input, { directory })
    await expect(
      voiceModel.generate(database, input, { directory })
    ).rejects.toThrow('já está sendo gerado')
    await first

    expect(countSpeeches(fetchMock)).toBe(1)
  })

  test('tells the credits are over, and records nothing', async () => {
    const { database, id, directory } = await setup()
    saveKey(database)
    stubService(() =>
      Response.json({ detail: { status: 'quota_exceeded' } }, { status: 401 })
    )

    await expect(
      voiceModel.generate(
        database,
        { generationId: id, block: 1, voice: ana, modelId: 'eleven_v3' },
        { directory }
      )
    ).rejects.toThrow('Os créditos da ElevenLabs')
    expect(generationModel.findById(database, id)?.voiceAudios).toEqual([])
  })
})
