// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import sharp from 'sharp'
import { expect, onTestFinished, test } from 'vitest'

import { readCatalogImage } from '@/infra/catalog/image'
import { migrationsFolder } from '@/infra/database/file'
import { productCodes, products } from '@/infra/database/schema'
import { registerSearchText } from '@/infra/database/search-text'
import { checkCatalogImage } from '@/models/catalog/catalog'
import type { Product } from '@/models/product/product'
import { productRepo } from '@/repositories/product-repo'

import { catalogExportModel } from './model'

const EAN = '7891000100103'
const CATALOG_EAN = '7891000053508'
const CATALOG_CODE = '7891000053515'

const createImage = async ({
  side,
  background
}: {
  side: number
  background: 'transparent' | 'white'
}) => {
  const product = await sharp({
    create: {
      width: side / 2,
      height: side / 2,
      channels: 4,
      background: '#c0392b'
    }
  })
    .png()
    .toBuffer()

  return sharp({
    create: {
      width: side,
      height: side,
      channels: 4,
      background:
        background === 'white' ? '#ffffff' : { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([{ input: product, left: side / 4, top: side / 4 }])
    .png()
    .toBuffer()
}

const setup = async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'catalog-export-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))

  const photos = path.join(directory, 'photos')
  const ean = path.join(directory, 'ean')
  const noEan = path.join(directory, 'no-ean')
  await Promise.all([photos, ean, noEan].map((folder) => mkdir(folder)))

  const sqlite = new Database(':memory:')
  registerSearchText(sqlite)
  const database = drizzle({ client: sqlite })
  migrate(database, { migrationsFolder })

  const addProduct = async (
    {
      codes,
      ...product
    }: Omit<
      Product,
      'id' | 'photo' | 'voiceText' | 'signName' | 'signBrand' | 'signUnit'
    >,
    photo?: Buffer
  ) => {
    const id = randomUUID()
    const fileName = photo ? `${id}.png` : null
    if (photo && fileName) await writeFile(path.join(photos, fileName), photo)
    database
      .insert(products)
      .values({ ...product, id, photo: fileName })
      .run()
    database
      .insert(productCodes)
      .values(codes.map((code) => ({ productId: id, code })))
      .run()
    return id
  }

  return { database, photos, ean, noEan, addProduct }
}

const read = (file: Uint8Array | undefined) => new TextDecoder().decode(file)

test('exports the products that fit the catalog in its folders', async () => {
  const { database, addProduct, ...directories } = await setup()
  const photo = await createImage({ side: 1600, background: 'transparent' })
  await addProduct(
    {
      codes: [EAN],
      description: 'Leite Condensado Moça',
      unit: '395 g'
    },
    photo
  )
  await addProduct(
    {
      codes: ['2001'],
      description: 'Pão Francês',
      unit: null
    },
    photo
  )

  const { files } = await catalogExportModel.build(database, directories)

  expect(Object.keys(files).toSorted((a, b) => a.localeCompare(b))).toEqual([
    `ean/${EAN}.json`,
    `ean/${EAN}.png`,
    'no-ean/pao-frances.png',
    'relatorio.txt'
  ])
  expect(JSON.parse(read(files[`ean/${EAN}.json`]))).toEqual({
    description: 'Leite Condensado Moça',
    unit: '395 g'
  })
  const image = await readCatalogImage(Buffer.from(files[`ean/${EAN}.png`]))
  expect(checkCatalogImage(image)).toEqual([])
})

test('exports a group with its other EANs, after the single products', async () => {
  const { database, addProduct, ...directories } = await setup()
  const photo = await createImage({ side: 1600, background: 'transparent' })
  const details = { unit: '85 g' }
  await addProduct(
    {
      codes: [EAN, '7891000100110', '7891000100127', '2001'],
      description: 'Sabonete',
      ...details
    },
    photo
  )
  await addProduct(
    {
      codes: ['7891000100127', '7891000100134'],
      description: 'Amaciante',
      ...details
    },
    photo
  )
  await addProduct(
    { codes: ['7891000100134'], description: 'Sabonete Erva-Doce', ...details },
    photo
  )

  const { files } = await catalogExportModel.build(database, directories)

  expect(Object.keys(files).toSorted((a, b) => a.localeCompare(b))).toEqual([
    `ean/${EAN}.json`,
    `ean/${EAN}.png`,
    'ean/7891000100134.json',
    'ean/7891000100134.png',
    'relatorio.txt'
  ])
  expect(JSON.parse(read(files[`ean/${EAN}.json`]))).toEqual({
    description: 'Sabonete',
    ...details,
    codes: ['7891000100110', '7891000100127']
  })
  expect(read(files['relatorio.txt'])).toContain(
    '7891000100127, 7891000100134 · Amaciante: O EAN 7891000100134 já foi exportado em outro produto'
  )
})

test('reports the products left out and why', async () => {
  const { database, addProduct, ...directories } = await setup()
  const transparent = await createImage({
    side: 1600,
    background: 'transparent'
  })
  const catalogImage = await createImage({
    side: 700,
    background: 'transparent'
  })
  await writeFile(path.join(directories.ean, `${CATALOG_EAN}.json`), '{}')
  await writeFile(
    path.join(directories.ean, '7891000053522.json'),
    JSON.stringify({
      description: 'Sabonete Albany',
      unit: '85 g',
      codes: [CATALOG_CODE]
    })
  )
  await writeFile(path.join(directories.noEan, 'picanha.png'), catalogImage)

  await addProduct(
    {
      codes: ['1'],
      description: 'Alface',
      unit: null
    },
    await createImage({ side: 1600, background: 'white' })
  )
  await addProduct(
    {
      codes: ['2'],
      description: 'Banana',
      unit: null
    },
    await createImage({ side: 400, background: 'transparent' })
  )
  await addProduct(
    {
      codes: ['3'],
      description: 'Coxão Mole',
      unit: null
    },
    catalogImage
  )
  await addProduct(
    {
      codes: ['4'],
      description: 'Laranja',
      unit: null
    },
    transparent
  )
  await addProduct(
    {
      codes: ['5'],
      description: 'laranja',
      unit: null
    },
    transparent
  )
  await addProduct(
    {
      codes: [EAN, CATALOG_CODE],
      description: 'Sabonete Albany',
      unit: '85 g'
    },
    transparent
  )
  await addProduct({
    codes: ['6'],
    description: 'Pepino',
    unit: null
  })
  await addProduct(
    {
      codes: [CATALOG_EAN],
      description: 'Café Pilão',
      unit: '500 g'
    },
    transparent
  )

  const { files } = await catalogExportModel.build(database, directories)

  expect(Object.keys(files).toSorted((a, b) => a.localeCompare(b))).toEqual([
    'no-ean/laranja.png',
    'relatorio.txt'
  ])
  const [pending, inCatalog] = read(files['relatorio.txt']).split(
    'Produtos que já estão no catálogo:',
    2
  )
  expect(pending).toContain('1 · Alface: A foto não tem fundo transparente')
  expect(pending).toMatch(/2 · Banana: O lado da imagem precisa ter/)
  expect(inCatalog).toContain('3 · Coxão Mole: A foto é uma imagem do catálogo')
  expect(pending).toContain(
    '5 · laranja: Outro produto já foi exportado como laranja.png'
  )
  expect(pending).toContain('6 · Pepino: Sem foto')
  expect(inCatalog).toContain(
    `${CATALOG_CODE}, ${EAN} · Sabonete Albany: O EAN ${CATALOG_CODE} já está no catálogo`
  )
  expect(inCatalog).toContain(
    `${CATALOG_EAN} · Café Pilão: O EAN ${CATALOG_EAN} já está no catálogo`
  )
})

test('exports only the products that are new or changed since the last export', async () => {
  const { database, addProduct, ...directories } = await setup()
  const photo = await createImage({ side: 1600, background: 'transparent' })
  const id = await addProduct(
    { codes: [EAN], description: 'Leite Condensado Moça', unit: '395 g' },
    photo
  )

  const first = await catalogExportModel.build(database, directories)
  expect(first.exportedCount).toBe(1)

  const second = await catalogExportModel.build(database, directories)
  expect(second.exportedCount).toBe(0)
  expect(Object.keys(second.files)).toEqual(['relatorio.txt'])
  expect(read(second.files['relatorio.txt'])).toContain(
    `${EAN} · Leite Condensado Moça: Já exportado, sem mudanças desde então`
  )

  const all = await catalogExportModel.build(database, {
    ...directories,
    all: true
  })
  expect(all.exportedCount).toBe(1)
  expect(Object.keys(all.files)).toContain(`ean/${EAN}.png`)

  database
    .update(products)
    .set({ unit: '390 g' })
    .where(eq(products.id, id))
    .run()
  const changed = await catalogExportModel.build(database, directories)
  expect(changed.exportedCount).toBe(1)
})

test('gives each store product its catalog status', async () => {
  const { database, addProduct, ...directories } = await setup()
  const transparent = await createImage({
    side: 1600,
    background: 'transparent'
  })
  await writeFile(
    path.join(directories.ean, `${CATALOG_EAN}.json`),
    JSON.stringify({ description: 'Café Pilão', unit: '500 g' })
  )
  const now = new Date(2026, 10, 9)

  const inCatalog = await addProduct(
    { codes: [CATALOG_EAN], description: 'Café Pilão', unit: '500 g' },
    transparent
  )
  const exported = await addProduct(
    { codes: [EAN], description: 'Leite Condensado Moça', unit: '395 g' },
    transparent
  )
  await catalogExportModel.build(database, { ...directories, now })
  const ready = await addProduct(
    { codes: ['4'], description: 'Laranja', unit: null },
    transparent
  )
  const withBackground = await addProduct(
    { codes: ['1'], description: 'Alface', unit: null },
    await createImage({ side: 1600, background: 'white' })
  )
  const withoutPhoto = await addProduct({
    codes: ['6'],
    description: 'Pepino',
    unit: null
  })

  const statuses = await catalogExportModel.listStatuses(database, directories)

  expect(statuses.get(inCatalog)).toEqual({
    kind: 'in-catalog',
    reason: `O EAN ${CATALOG_EAN} já está no catálogo`
  })
  expect(statuses.get(exported)).toEqual({ kind: 'exported', exportedAt: now })
  expect(statuses.get(ready)).toEqual({ kind: 'ready' })
  // The image is only checked for the products a page shows
  expect(statuses.get(withBackground)).toEqual({ kind: 'ready' })
  expect(statuses.get(withoutPhoto)).toEqual({
    kind: 'pending',
    reason: 'Sem foto'
  })

  const page = productRepo.listByIds(database, [ready, withBackground])
  const checked = await catalogExportModel.checkPhotos(
    page,
    statuses,
    directories
  )

  expect(checked.get(ready)).toEqual({ kind: 'ready' })
  expect(checked.get(withBackground)).toEqual({
    kind: 'pending',
    reason: expect.stringContaining('A foto não tem fundo transparente')
  })
})
