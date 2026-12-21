// @vitest-environment node
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { describe, expect, onTestFinished, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import {
  generations,
  productCodes,
  products,
  templates
} from '@/infra/database/schema'
import { registerSearchText } from '@/infra/database/search-text'
import { AppError } from '@/infra/errors'
import { offerModel } from '@/models/offer/model'
import { createOfferContent, type OfferContent } from '@/models/offer/offer'
import type { Product } from '@/models/product/product'
import { radioAdModel } from '@/models/radio-ad/model'

import { generationModel, type OfferRenderer } from './model'

const product: Product = {
  id: '0b6f3c1e-5d2a-4f8b-9c1d-2e3f4a5b6c7d',
  codes: ['7891000100103'],
  description: 'Leite Condensado Moça',
  unit: '395 g',
  voiceText: null,
  signName: null,
  brand: null,
  signUnit: null,
  photo: null
}

const renderer: OfferRenderer = {
  renderPage: async (pageNumber, format) =>
    new TextEncoder().encode(`png ${pageNumber} ${format.id}`),
  renderPdf: async () => new TextEncoder().encode('pdf')
}

const setup = async () => {
  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  registerSearchText(sqlite)
  const database = drizzle({ client: sqlite, relations })
  migrate(database, { migrationsFolder })
  const { codes, ...row } = product
  database.insert(products).values(row).run()
  database
    .insert(productCodes)
    .values(codes.map((code) => ({ productId: product.id, code })))
    .run()
  database
    .insert(templates)
    .values({
      id: 'mercado',
      name: 'Mercado',
      primaryColor: '#1e3a8a',
      accentColor: '#dc2626',
      position: 0
    })
    .run()

  const directory = await mkdtemp(path.join(tmpdir(), 'generations-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))

  return { database, directory }
}

const twoPages = (): OfferContent => {
  const content = createOfferContent('mercado')
  content.pages[0].slots[0] = { product, priceInCents: 799 }
  content.pages.push(createOfferContent('mercado').pages[0])
  return content
}

describe('create', () => {
  test('writes every page, the PDF and the export under the generation id', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))

    const generation = await generationModel.create(database, renderer, {
      directory
    })

    expect(generation).toMatchObject({
      number: 1,
      pageCount: 2,
      hasStories: true
    })
    const folder = path.join(directory, String(generation?.id))
    const files = await readdir(folder)
    expect(files.toSorted((a, b) => a.localeCompare(b))).toEqual([
      'pagina-1-stories.png',
      'pagina-1.png',
      'pagina-2-stories.png',
      'pagina-2.png',
      'paginas.pdf'
    ])
    expect(await readFile(path.join(folder, 'pagina-2.png'), 'utf8')).toBe(
      'png 2 feed'
    )
    expect(
      await readFile(path.join(folder, 'pagina-2-stories.png'), 'utf8')
    ).toBe('png 2 story')
    const offerExport = JSON.parse(
      generationModel.findExport(database, generation.id) ?? ''
    )
    expect(offerExport.pages[0].products).toEqual([
      expect.objectContaining({
        description: 'Leite Condensado Moça',
        price: '7,99'
      })
    ])
  })

  test('keeps what was generated when the product changes later', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })

    database.update(products).set({ description: 'Creme de Leite' }).run()

    const offerExport = generationModel.findExport(database, generation.id)
    expect(offerExport).toContain('Leite Condensado')
    expect(offerExport).not.toContain('Creme de Leite')
  })

  test('records the radio ad script with the saved template and dictionary', async () => {
    const { database, directory } = await setup()
    radioAdModel.save(
      database,
      {
        pronunciations: [{ term: 'Moça', spoken: 'Mossa' }],
        radioScript: {
          opening: 'Atenção!',
          closings: [],
          sequence: { start: [], middle: [], end: [] },
          priceMarkers: ['somente'],
          speakRepeatedOnce: true
        }
      },
      radioAdModel.findVersion(database)
    )
    offerModel.save(database, twoPages(), offerModel.findVersion(database))

    const generation = await generationModel.create(database, renderer, {
      directory
    })

    expect(
      generationModel.findById(database, generation.id)?.radioScript
    ).toEqual({
      version: 3,
      script:
        'Atenção!\n\n- leite condensado Mossa, trezentos e noventa e cinco gramas, somente: sete e noventa e nove',
      blocks: [
        {
          pageNumber: 1,
          text: 'Atenção!\n\n- leite condensado Mossa, trezentos e noventa e cinco gramas, somente: sete e noventa e nove'
        }
      ],
      list: [
        {
          number: 1,
          text: 'leite condensado Mossa, trezentos e noventa e cinco gramas',
          price: '7,99'
        }
      ]
    })
  })

  test('numbers the generations in order, newest first', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))

    await generationModel.create(database, renderer, { directory })
    offerModel.save(
      database,
      createOfferContent('mercado'),
      offerModel.findVersion(database)
    )
    await generationModel.create(database, renderer, { directory })

    expect(
      generationModel.list(database).map(({ number, pageCount }) => ({
        number,
        pageCount
      }))
    ).toEqual([
      { number: 2, pageCount: 1 },
      { number: 1, pageCount: 2 }
    ])
  })

  test('keeps the validity it was generated with', async () => {
    const { database, directory } = await setup()
    offerModel.save(
      database,
      { ...twoPages(), validUntil: '2026-11-12' },
      offerModel.findVersion(database)
    )
    await generationModel.create(database, renderer, { directory })

    offerModel.save(
      database,
      { ...twoPages(), validUntil: null },
      offerModel.findVersion(database)
    )
    await generationModel.create(database, renderer, { directory })

    expect(
      generationModel.list(database).map(({ validUntil }) => validUntil)
    ).toEqual([null, '2026-11-12'])
  })

  test('leaves no row or file when rendering fails', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))

    await expect(
      generationModel.create(
        database,
        {
          ...renderer,
          renderPdf: () => Promise.reject(new Error('Chromium crashed'))
        },
        { directory }
      )
    ).rejects.toThrow('Chromium crashed')

    expect(generationModel.list(database)).toEqual([])
    expect(await readdir(directory)).toEqual([])
  })

  test('refuses to generate while the instance has no offer', async () => {
    const { database, directory } = await setup()

    await expect(
      generationModel.create(database, renderer, { directory })
    ).rejects.toThrow(AppError)
    expect(await readdir(directory)).toEqual([])
  })
})

describe('remove', () => {
  test('removes the generation and its files, keeping the others', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const first = await generationModel.create(database, renderer, {
      directory
    })
    const second = await generationModel.create(database, renderer, {
      directory
    })

    await generationModel.remove(database, first.id, { directory })

    expect(generationModel.list(database)).toEqual([second])
    expect(await readdir(directory)).toEqual([String(second.id)])
  })

  test('refuses an unknown id', async () => {
    const { database, directory } = await setup()

    await expect(
      generationModel.remove(database, 42, { directory })
    ).rejects.toThrow(AppError)
  })

  test('deleting the newest keeps its id out of later generations', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const first = await generationModel.create(database, renderer, {
      directory
    })
    await generationModel.remove(database, first.id, { directory })

    const next = await generationModel.create(database, renderer, { directory })

    expect(next?.id).toBeGreaterThan(first.id)
  })
})

describe('removeUnfinished', () => {
  test('removes temporary folders and keeps finished generations', async () => {
    const { directory } = await setup()
    await mkdir(path.join(directory, '.tmp-interrupted'))
    await mkdir(path.join(directory, '7'))

    await generationModel.removeUnfinished(directory)

    expect(await readdir(directory)).toEqual(['7'])
  })

  test('ignores a missing folder', async () => {
    const { directory } = await setup()

    await expect(
      generationModel.removeUnfinished(path.join(directory, 'missing'))
    ).resolves.toBeUndefined()
  })
})

const butchery = (): OfferContent => {
  const content = createOfferContent('mercado')
  content.pages[0] = {
    ...content.pages[0],
    layout: 4,
    slots: content.pages[0].slots.with(1, { product, priceInCents: 3990 })
  }
  return content
}

describe('copyPages', () => {
  test('appends the chosen pages after the current ones, keeping the generation', async () => {
    const { database, directory } = await setup()
    offerModel.save(
      database,
      { ...twoPages(), validUntil: '2026-11-12' },
      offerModel.findVersion(database)
    )
    const generation = await generationModel.create(database, renderer, {
      directory
    })
    offerModel.save(
      database,
      {
        ...createOfferContent('mercado'),
        validUntil: null
      },
      offerModel.findVersion(database)
    )
    const opened = offerModel.findVersion(database)

    expect(
      generationModel.copyPages(database, {
        id: generation.id,
        pageNumbers: [1]
      })
    ).toEqual({
      status: 'copied',
      pageCount: 1,
      missingProductCount: 0
    })

    // An editor opened before the copy must not save the offer without the copied pages (#169)
    expect(offerModel.findVersion(database)).toBeGreaterThan(opened ?? 0)
    const offer = offerModel.findCurrent(database)
    expect(offer?.validUntil).toBeNull()
    expect(offer?.pages).toHaveLength(2)
    expect(offer?.pages[1].slots[0]).toEqual({ product, priceInCents: 799 })
    expect(offerModel.findBackup(database)?.pageCount).toBe(1)
    expect(generationModel.findById(database, generation.id)?.pageCount).toBe(2)
  })

  test('keeps the layout and slot of each product', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, butchery(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })

    generationModel.copyPages(database, { id: generation.id, pageNumbers: [1] })

    const copied = offerModel.findCurrent(database)?.pages[1]
    expect(copied?.layout).toBe(4)
    expect(copied?.slots[1]?.product.id).toBe(product.id)
  })

  test('keeps the price the offer already shows for the same product', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, butchery(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })
    const current = butchery()
    current.pages[0].slots[1] = { product, priceInCents: 4290 }
    offerModel.save(database, current, offerModel.findVersion(database))

    generationModel.copyPages(database, { id: generation.id, pageNumbers: [1] })

    expect(
      offerModel.findCurrent(database)?.pages[1].slots[1]?.priceInCents
    ).toBe(4290)
  })

  test('finds the product by its codes when the id is gone', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, butchery(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })
    offerModel.save(
      database,
      createOfferContent('mercado'),
      offerModel.findVersion(database)
    )
    database.delete(products).run()
    const { codes, ...row } = product
    const otherId = '9c8b7a6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d'
    database
      .insert(products)
      .values({ ...row, id: otherId })
      .run()
    database
      .insert(productCodes)
      .values(codes.map((code) => ({ productId: otherId, code })))
      .run()

    generationModel.copyPages(database, { id: generation.id, pageNumbers: [1] })

    expect(
      offerModel.findCurrent(database)?.pages[1].slots[1]?.product.id
    ).toBe(otherId)
  })

  test('leaves the slot of a product that no longer exists empty', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, butchery(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })
    offerModel.save(
      database,
      createOfferContent('mercado'),
      offerModel.findVersion(database)
    )
    database.delete(products).run()

    expect(
      generationModel.copyPages(database, {
        id: generation.id,
        pageNumbers: [1]
      })
    ).toEqual({
      status: 'copied',
      pageCount: 1,
      missingProductCount: 1
    })
    expect(
      offerModel.findCurrent(database)?.pages[1].slots.every((slot) => !slot)
    ).toBe(true)
  })

  test('rebuilds the pages of a generation recorded before they were stored', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, butchery(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })
    database.update(generations).set({ pages: null }).run()

    generationModel.copyPages(database, { id: generation.id, pageNumbers: [1] })

    const copied = offerModel.findCurrent(database)?.pages[1]
    expect(copied?.layout).toBe(3)
    expect(copied?.slots[0]).toEqual({ product, priceInCents: 3990 })
  })

  test('refuses a page the generation does not have', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })

    expect(() =>
      generationModel.copyPages(database, {
        id: generation.id,
        pageNumbers: [3]
      })
    ).toThrow(AppError)
    expect(() =>
      generationModel.copyPages(database, { id: 999, pageNumbers: [1] })
    ).toThrow(AppError)
    expect(offerModel.findCurrent(database)?.pages).toHaveLength(2)
  })
})

describe('saveScriptEdit', () => {
  test('keeps the generated script and stores the edit apart', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })

    const saved = generationModel.saveScriptEdit(database, {
      generationId: generation.id,
      block: 1,
      text: '[animado] Só hoje!'
    })

    const found = generationModel.findById(database, generation.id)
    expect(found?.radioScript).toEqual(generation.radioScript)
    expect(found?.scriptEdits).toEqual([
      { block: 1, text: '[animado] Só hoje!', editedAt: expect.any(Number) }
    ])
    expect(saved.scriptEdits).toEqual(found?.scriptEdits)
  })

  test('refuses a block the script lacks', async () => {
    const { database, directory } = await setup()
    offerModel.save(database, twoPages(), offerModel.findVersion(database))
    const generation = await generationModel.create(database, renderer, {
      directory
    })

    expect(() =>
      generationModel.saveScriptEdit(database, {
        generationId: generation.id,
        block: 2,
        text: 'Arte vazia'
      })
    ).toThrow(AppError)
  })
})
