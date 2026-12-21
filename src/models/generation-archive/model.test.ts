// @vitest-environment node
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { strToU8, unzipSync, type Zippable, zipSync } from 'fflate'
import { describe, expect, onTestFinished, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { generations } from '@/infra/database/schema'
import { AppError } from '@/infra/errors'
import { generationModel, type OfferRenderer } from '@/models/generation/model'
import { offerModel } from '@/models/offer/model'
import { createOfferContent } from '@/models/offer/offer'
import { posterFormats } from '@/models/poster/poster'

import { generationArchiveModel } from './model'

const PNG = [137, 80, 78, 71, 13, 10, 26, 10]

const renderer: OfferRenderer = {
  renderPage: async (pageNumber, format) =>
    new Uint8Array([...PNG, ...strToU8(`page ${pageNumber} ${format.id}`)]),
  renderPdf: async () => strToU8('%PDF-1.7 pages')
}

const setup = async () => {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  const database = drizzle({ client: sqlite, relations })
  migrate(database, { migrationsFolder })
  const directory = await mkdtemp(path.join(tmpdir(), 'generation-archive-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  return { database, directory }
}

const generate = async ({
  database,
  directory
}: Awaited<ReturnType<typeof setup>>) => {
  const content = createOfferContent('mercado')
  content.validUntil = '2026-11-12'
  content.pages.push(createOfferContent('mercado').pages[0])
  offerModel.save(database, content, offerModel.findVersion(database))
  const generation = await generationModel.create(database, renderer, {
    directory
  })
  if (!generation) throw new Error('No generation')
  return generation
}

const listSorted = async (folder: string) => {
  const entries = await readdir(folder)
  return entries.toSorted((a, b) => a.localeCompare(b))
}

const stream = async function* (data: Uint8Array) {
  yield data
}

const exportArchive = async (instance: Awaited<ReturnType<typeof setup>>) => {
  const generation = await generate(instance)
  const result = await generationArchiveModel.create(
    instance.database,
    generation.id,
    { directory: instance.directory }
  )
  if (!result) throw new Error('No archive')
  return { generation, archive: result.archive }
}

describe('create', () => {
  test('holds the pages, the PDF, the texts and the manifest', async () => {
    const instance = await setup()
    const { generation, archive } = await exportArchive(instance)

    const files = unzipSync(archive)
    expect(Object.keys(files).toSorted((a, b) => a.localeCompare(b))).toEqual([
      'geracao.json',
      'lista.md',
      'ofertas.json',
      'pagina-1-stories.png',
      'pagina-1.png',
      'pagina-2-stories.png',
      'pagina-2.png',
      'paginas.pdf',
      'roteiro.md'
    ])
    expect(JSON.parse(new TextDecoder().decode(files['geracao.json']))).toEqual(
      {
        format: 'sb-instagram-generation',
        version: 1,
        number: generation.number,
        pageCount: 2,
        createdAt: generation.createdAt.toISOString(),
        radioScript: generation.radioScript,
        pages: generationModel.findTexts(instance.database, generation.id)
          ?.pages
      }
    )
    expect(new TextDecoder().decode(files['ofertas.json'])).toBe(
      generationModel.findExport(instance.database, generation.id)
    )
  })

  test('carries the edited script, and the import keeps the edits (#188)', async () => {
    const source = await setup()
    const generation = await generate(source)
    const radioScript = {
      version: 3,
      script: 'Primeira\n\nSegunda',
      blocks: [
        { pageNumber: 1, text: 'Primeira' },
        { pageNumber: 2, text: 'Segunda' }
      ],
      list: []
    }
    const scriptEdits = [{ block: 2, text: 'Editada', editedAt: 1 }]
    source.database
      .update(generations)
      .set({ radioScript, scriptEdits })
      .where(eq(generations.id, generation.id))
      .run()

    const result = await generationArchiveModel.create(
      source.database,
      generation.id,
      { directory: source.directory }
    )
    const files = unzipSync(result?.archive ?? new Uint8Array())
    expect(new TextDecoder().decode(files['roteiro.md'])).toBe(
      'Primeira\n\nEditada\n'
    )

    const target = await setup()
    const preview = await generationArchiveModel.prepareImport(
      target.database,
      stream(result?.archive ?? new Uint8Array()),
      { directory: target.directory }
    )
    const imported = await generationArchiveModel.importPrepared(
      target.database,
      preview.token,
      { directory: target.directory }
    )
    expect(imported).toMatchObject({ radioScript, scriptEdits })
  })

  test('returns nothing for a generation that is gone or misses a file', async () => {
    const instance = await setup()
    const generation = await generate(instance)
    await rm(
      path.join(instance.directory, String(generation.id), 'paginas.pdf')
    )

    expect(
      await generationArchiveModel.create(instance.database, generation.id, {
        directory: instance.directory
      })
    ).toBeUndefined()
    expect(
      await generationArchiveModel.create(instance.database, 99, {
        directory: instance.directory
      })
    ).toBeUndefined()
  })
})

describe('prepareImport and importPrepared', () => {
  test('add the generation with the next number and its original date', async () => {
    const source = await setup()
    const { generation, archive } = await exportArchive(source)
    const target = await setup()
    await generate(target)
    await generate(target)

    const preview = await generationArchiveModel.prepareImport(
      target.database,
      stream(archive),
      { directory: target.directory }
    )
    expect(preview).toMatchObject({
      number: generation.number,
      pageCount: 2,
      createdAt: generation.createdAt.toISOString(),
      validUntil: '2026-11-12',
      nextNumber: 3
    })
    expect(generationModel.list(target.database)).toHaveLength(2)

    const imported = await generationArchiveModel.importPrepared(
      target.database,
      preview.token,
      {
        directory: target.directory
      }
    )

    expect(imported).toMatchObject({
      number: 3,
      pageCount: 2,
      hasStories: true,
      validUntil: '2026-11-12',
      radioScript: generation.radioScript,
      createdAt: generation.createdAt
    })
    expect(generationModel.findTexts(target.database, imported.id)).toEqual(
      generationModel.findTexts(source.database, generation.id)
    )
    const folder = path.join(target.directory, String(imported.id))
    expect(await listSorted(folder)).toEqual([
      'pagina-1-stories.png',
      'pagina-1.png',
      'pagina-2-stories.png',
      'pagina-2.png',
      'paginas.pdf'
    ])
    expect(await readFile(path.join(folder, 'pagina-2-stories.png'))).toEqual(
      Buffer.from(await renderer.renderPage(2, posterFormats[1]))
    )
    // Only the generation folders stay, no temporary one
    expect(await listSorted(target.directory)).toEqual(['1', '2', '3'])
  })

  test('import the same file twice as two generations', async () => {
    const source = await setup()
    const { archive } = await exportArchive(source)
    const target = await setup()
    const options = { directory: target.directory }

    for (let time = 0; time < 2; time++) {
      const { token } = await generationArchiveModel.prepareImport(
        target.database,
        stream(archive),
        options
      )
      await generationArchiveModel.importPrepared(
        target.database,
        token,
        options
      )
    }

    expect(
      generationModel.list(target.database).map(({ number }) => number)
    ).toEqual([2, 1])
  })

  test('imports a generation recorded before the Stories arts with the feed only', async () => {
    const archive = await tamper((files) => {
      delete files['pagina-1-stories.png']
      delete files['pagina-2-stories.png']
    })
    const target = await setup()
    const options = { directory: target.directory }

    const { token } = await generationArchiveModel.prepareImport(
      target.database,
      stream(archive),
      options
    )
    const imported = await generationArchiveModel.importPrepared(
      target.database,
      token,
      options
    )

    expect(imported.hasStories).toBe(false)
    const exported = await generationArchiveModel.create(
      target.database,
      imported.id,
      options
    )
    const names = Object.keys(unzipSync(exported?.archive ?? new Uint8Array()))
    expect(names.filter((name) => name.startsWith('pagina-'))).toEqual([
      'pagina-1.png',
      'pagina-2.png'
    ])
  })

  test('discarding leaves the instance as it was', async () => {
    const source = await setup()
    const { archive } = await exportArchive(source)
    const target = await setup()
    const options = { directory: target.directory }

    const { token } = await generationArchiveModel.prepareImport(
      target.database,
      stream(archive),
      options
    )
    await generationArchiveModel.discardImport(token, options)

    expect(await readdir(target.directory)).toEqual([])
    await expect(
      generationArchiveModel.importPrepared(target.database, token, options)
    ).rejects.toThrow('Envie o arquivo de novo')
    expect(generationModel.list(target.database)).toEqual([])
  })

  test('removes the row when the folder cannot take the generation id', async () => {
    const source = await setup()
    const { archive } = await exportArchive(source)
    const target = await setup()
    const options = { directory: target.directory }
    const { token } = await generationArchiveModel.prepareImport(
      target.database,
      stream(archive),
      options
    )
    // A file in the way of the first id's folder makes the rename fail
    await writeFile(path.join(target.directory, '1'), 'x')

    await expect(
      generationArchiveModel.importPrepared(target.database, token, options)
    ).rejects.toThrow()
    expect(generationModel.list(target.database)).toEqual([])
  })
})

const tamper = async (change: (files: Zippable) => void) => {
  const source = await setup()
  const { archive } = await exportArchive(source)
  const files: Zippable = unzipSync(archive)
  change(files)
  return zipSync(files)
}

const manifestWith = (files: Zippable, fields: Record<string, unknown>) => {
  const manifest = JSON.parse(
    new TextDecoder().decode(files['geracao.json'] as Uint8Array)
  ) as Record<string, unknown>
  files['geracao.json'] = strToU8(JSON.stringify({ ...manifest, ...fields }))
}

describe('prepareImport refuses', () => {
  test.each<[string, (files: Zippable) => void, RegExp]>([
    [
      'a missing page',
      (files) => delete files['pagina-2.png'],
      /não é uma oferta gerada/
    ],
    [
      'an extra page',
      (files) => (files['pagina-3.png'] = files['pagina-1.png']),
      /não é uma oferta gerada/
    ],
    [
      'Stories arts for only some pages',
      (files) => delete files['pagina-2-stories.png'],
      /não é uma oferta gerada/
    ],
    [
      'a Stories art that is not a PNG',
      (files) => (files['pagina-1-stories.png'] = strToU8('not png')),
      /não é uma oferta gerada/
    ],
    [
      'a page that is not a PNG',
      (files) => (files['pagina-1.png'] = strToU8('not png')),
      /não é uma oferta gerada/
    ],
    [
      'a PDF that is not a PDF',
      (files) => (files['paginas.pdf'] = strToU8('nope')),
      /não é uma oferta gerada/
    ],
    [
      'a missing manifest',
      (files) => delete files['geracao.json'],
      /não é uma oferta gerada/
    ],
    [
      'a broken offer export',
      (files) => (files['ofertas.json'] = strToU8('{')),
      /não é uma oferta gerada/
    ],
    [
      'an unknown entry',
      (files) => (files['notas.txt'] = strToU8('oi')),
      /não é uma oferta gerada/
    ],
    [
      'an entry outside the folder',
      (files) => (files['../pagina-1.png'] = files['pagina-1.png']),
      /não é uma oferta gerada/
    ],
    [
      'a newer version',
      (files) => manifestWith(files, { version: 2 }),
      /versão mais nova/
    ]
  ])('%s', async (_label, change, message) => {
    const archive = await tamper(change)
    const target = await setup()

    const result = generationArchiveModel.prepareImport(
      target.database,
      stream(archive),
      {
        directory: target.directory
      }
    )

    await expect(result).rejects.toThrow(AppError)
    await expect(result).rejects.toThrow(message)
    expect(await readdir(target.directory)).toEqual([])
  })

  test('a file that is not a ZIP', async () => {
    const target = await setup()
    const archive = stream(strToU8('not a zip'))
    await expect(
      generationArchiveModel.prepareImport(target.database, archive, {
        directory: target.directory
      })
    ).rejects.toThrow(/não é uma oferta gerada/)
    expect(await readdir(target.directory)).toEqual([])
  })
})
