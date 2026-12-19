// @vitest-environment node
import { randomUUID } from 'node:crypto'
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { describe, expect, onTestFinished, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import {
  offerPageItems,
  offerPages,
  offers,
  productCodes,
  products
} from '@/infra/database/schema'
import { registerSearchText } from '@/infra/database/search-text'
import { AppError } from '@/infra/errors'

import { productModel } from './model'
import { getProductName, type Product, PRODUCTS_PAGE_SIZE } from './product'

const EAN = '7891000100103'
const catalogProduct = {
  description: 'Leite Condensado Moça',
  unit: '395 g'
}

const setup = async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'product-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))

  const catalog = path.join(directory, 'catalog')
  const photos = path.join(directory, 'photos')
  await mkdir(catalog)
  await mkdir(photos)
  await writeFile(
    path.join(catalog, `${EAN}.json`),
    JSON.stringify(catalogProduct)
  )
  await writeFile(path.join(catalog, `${EAN}.png`), 'catalog image')

  const sqlite = new Database(':memory:')
  sqlite.pragma('foreign_keys = ON')
  registerSearchText(sqlite)
  const database = drizzle({ client: sqlite })
  migrate(database, { migrationsFolder })

  const addProduct = (
    codes: string[],
    description: string,
    details: Partial<Omit<Product, 'id' | 'codes' | 'description'>> = {}
  ): Product => {
    const product: Product = {
      id: randomUUID(),
      codes: codes.toSorted((a, b) => a.localeCompare(b)),
      description,
      unit: null,
      voiceText: null,
      signName: null,
      brand: null,
      signUnit: null,
      photo: null,
      ...details
    }
    database
      .insert(products)
      .values({
        id: product.id,
        description: product.description,
        unit: product.unit,
        voiceText: product.voiceText,
        signName: product.signName,
        brand: product.brand,
        signUnit: product.signUnit,
        photo: product.photo
      })
      .run()
    database
      .insert(productCodes)
      .values(codes.map((code) => ({ productId: product.id, code })))
      .run()
    return product
  }

  const readPhoto = (fileName: string) =>
    readFile(path.join(photos, fileName), 'utf8')

  return { database, catalog, photos, addProduct, readPhoto }
}

// The products of the store only, as the tests before the catalog joined the list expect them
const listStore = async (
  database: Parameters<typeof productModel.list>[0],
  options: Parameters<typeof productModel.list>[1] = {}
) => {
  const { items, ...page } = await productModel.list(database, {
    ...options,
    filter: 'store'
  })
  return { ...page, products: items.map(({ product }) => product) }
}

const listStoreProducts = async (
  database: Parameters<typeof productModel.list>[0],
  options: Parameters<typeof productModel.list>[1] = {}
) => {
  const { products } = await listStore(database, options)
  return products
}

const listStoreNames = async (
  database: Parameters<typeof productModel.list>[0],
  options: Parameters<typeof productModel.list>[1] = {}
) => {
  const products = await listStoreProducts(database, options)
  return products.map(({ description }) => description)
}

const describeItems = async (
  database: Parameters<typeof productModel.list>[0],
  catalog: string,
  options: Parameters<typeof productModel.list>[1] = {}
) => {
  const { items } = await productModel.list(database, options, { catalog })
  return items.map(({ origin, product }) => `${origin}: ${product.description}`)
}

const exists = async (file: string) => {
  try {
    await access(file)
    return true
  } catch {
    return false
  }
}

describe('findByCode', () => {
  test('finds a product of the instance by any of its codes', async () => {
    const { database, catalog, addProduct } = await setup()
    const product = addProduct(['2001', EAN], 'Sabonete')

    expect(
      await productModel.findByCode(database, ' 2001', { catalog })
    ).toEqual({
      source: 'instance',
      products: [product]
    })
  })

  test('puts the single product before the groups with its code, smaller first', async () => {
    const { database, catalog, addProduct } = await setup()
    const all = addProduct(['2001', '2002', '2003'], 'Sabonete todas')
    const single = addProduct(['2001'], 'Sabonete lavanda')
    const pair = addProduct(['2001', '2002'], 'Sabonete lavanda e erva-doce')
    addProduct(['2002'], 'Sabonete erva-doce')

    const found = await productModel.findByCode(database, '2001', { catalog })

    expect(found).toEqual({ source: 'instance', products: [single, pair, all] })
  })

  test('falls back to the catalog for an EAN the instance does not know', async () => {
    const { database, catalog } = await setup()

    expect(
      await productModel.findByCode(database, ` ${EAN}\n`, { catalog })
    ).toEqual({
      source: 'catalog',
      product: { ean: EAN, codes: [EAN], brand: null, ...catalogProduct }
    })
  })

  test('finds a catalog product by one of its other EANs', async () => {
    const { database, catalog } = await setup()
    await writeFile(
      path.join(catalog, `${EAN}.json`),
      JSON.stringify({ ...catalogProduct, codes: ['7891000100110'] })
    )

    expect(
      await productModel.findByCode(database, '7891000100110', { catalog })
    ).toEqual({
      source: 'catalog',
      product: {
        ean: EAN,
        codes: [EAN, '7891000100110'],
        brand: null,
        ...catalogProduct
      }
    })
  })

  test('does not look up an internal code in the catalog', async () => {
    const { database, catalog } = await setup()
    await writeFile(
      path.join(catalog, '1234.json'),
      JSON.stringify(catalogProduct)
    )

    expect(await productModel.findByCode(database, '1234', { catalog })).toBe(
      undefined
    )
  })

  test('ignores a catalog file that breaks the schema', async () => {
    const { database, catalog } = await setup()
    await writeFile(
      path.join(catalog, `${EAN}.json`),
      '{"description":"Leite"}'
    )

    expect(await productModel.findByCode(database, EAN, { catalog })).toBe(
      undefined
    )
  })

  test('returns nothing for an empty code', async () => {
    const { database, catalog } = await setup()

    expect(await productModel.findByCode(database, '  ', { catalog })).toBe(
      undefined
    )
  })
})

describe('findWithCodes', () => {
  test('finds the product with exactly the same codes in any order', async () => {
    const { database, addProduct } = await setup()
    addProduct(['2001'], 'Sabonete lavanda')
    const pair = addProduct(['2001', '2002'], 'Sabonete lavanda e erva-doce')
    addProduct(['2001', '2002', '2003'], 'Sabonete todas')

    expect(productModel.findWithCodes(database, ['2002', ' 2001'])).toEqual(
      pair
    )
    expect(productModel.findWithCodes(database, ['2002'])).toBe(undefined)
    expect(productModel.findWithCodes(database, [])).toBe(undefined)
  })
})

describe('save', () => {
  test('refuses to keep a code saved before codes were digits only', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['PIC-01'], 'Picanha')

    await expect(
      productModel.save(
        database,
        {
          id: product.id,
          codes: ['PIC-01', '2001'],
          description: 'Picanha',
          unit: null
        },
        { catalog, photos }
      )
    ).rejects.toThrow('O código PIC-01 só pode ter números, até 14 dígitos.')
  })

  test('keeps the voice and sign texts when they are left out', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['2001'], 'Arroz branco Tio Manoel', {
      voiceText: 'arroz branco',
      signName: 'Arroz branco',
      brand: 'Tio Manoel',
      signUnit: '5 quilos'
    })

    const saved = await productModel.save(
      database,
      {
        id: product.id,
        codes: ['2001', '2002'],
        description: product.description,
        unit: null
      },
      { catalog, photos }
    )

    expect(saved).toMatchObject({
      voiceText: 'arroz branco',
      signName: 'Arroz branco',
      brand: 'Tio Manoel',
      signUnit: '5 quilos'
    })
    expect(productModel.findById(database, product.id)).toEqual(saved)
  })

  test('clears the sign texts saved as null', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['2001'], 'Arroz branco Tio Manoel', {
      signName: 'Arroz branco',
      brand: 'Tio Manoel',
      signUnit: '5 quilos'
    })

    const saved = await productModel.save(
      database,
      {
        id: product.id,
        codes: ['2001'],
        description: product.description,
        unit: null,
        signName: null,
        brand: null,
        signUnit: null
      },
      { catalog, photos }
    )

    expect(saved).toMatchObject({
      signName: null,
      brand: null,
      signUnit: null
    })
  })

  test('saves a new catalog product with a copy of its image', async () => {
    const { database, catalog, photos, readPhoto } = await setup()

    const saved = await productModel.save(
      database,
      { codes: [EAN], ...catalogProduct, photo: { kind: 'ean', ean: EAN } },
      { catalog, photos }
    )

    expect(saved).toMatchObject({ codes: [EAN], photo: `${EAN}.png` })
    expect(await readPhoto(`${EAN}.png`)).toBe('catalog image')
    expect(productModel.findById(database, saved.id)).toEqual(saved)
  })

  test('saves a product without photo when the catalog has no image', async () => {
    const { database, catalog, photos } = await setup()

    const saved = await productModel.save(
      database,
      {
        codes: ['7891000053508'],
        ...catalogProduct,
        photo: { kind: 'ean', ean: '7891000053508' }
      },
      { catalog, photos }
    )

    expect(saved.photo).toBe(null)
  })

  test('updates a product by id and replaces its codes', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['2001'], 'Picanha')

    await productModel.save(
      database,
      {
        id: product.id,
        codes: ['2002', ' 2003', '2002'],
        description: 'Picanha bovina',
        unit: 'Kg'
      },
      { catalog, photos }
    )

    expect(productModel.findById(database, product.id)).toEqual({
      ...product,
      codes: ['2002', '2003'],
      description: 'Picanha bovina',
      unit: 'Kg'
    })
    expect(database.select().from(products).all()).toHaveLength(1)
  })

  test('takes a code another product has, but never the same codes', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const single = addProduct(['2001'], 'Sabonete lavanda')
    const details = { description: 'Sabonete', unit: null }

    const group = await productModel.save(
      database,
      { codes: ['2001', '2002'], ...details },
      { catalog, photos }
    )
    expect(group.codes).toEqual(['2001', '2002'])

    await expect(
      productModel.save(
        database,
        { codes: ['2002', '2001'], ...details },
        { catalog, photos }
      )
    ).rejects.toThrow(AppError)
    await expect(
      productModel.save(
        database,
        { id: group.id, codes: ['2001'], ...details },
        { catalog, photos }
      )
    ).rejects.toThrow(AppError)
    expect(productModel.findById(database, single.id)).toEqual(single)
    expect(productModel.findById(database, group.id)).toEqual(group)
  })

  test('rejects a product without codes or with a code that could leave the photos folder', async () => {
    const { database, catalog, photos } = await setup()
    const details = { description: 'Picanha', unit: null }

    await expect(
      productModel.save(
        database,
        { codes: [' '], ...details },
        { catalog, photos }
      )
    ).rejects.toThrow()
    await expect(
      productModel.save(
        database,
        { codes: ['../logo'], ...details },
        { catalog, photos }
      )
    ).rejects.toThrow()
  })

  test('refuses an id that is not saved', async () => {
    const { database, catalog, photos } = await setup()

    await expect(
      productModel.save(
        database,
        {
          id: randomUUID(),
          codes: ['2001'],
          description: 'Picanha',
          unit: null
        },
        { catalog, photos }
      )
    ).rejects.toThrow(AppError)
  })

  test('renames the photo when the product becomes a group and back', async () => {
    const { database, catalog, photos, addProduct, readPhoto } = await setup()
    const product = addProduct(['2001'], 'Sabonete', { photo: '2001.png' })
    await writeFile(path.join(photos, '2001.png'), 'photo')
    const details = { description: 'Sabonete', unit: null }

    const group = await productModel.save(
      database,
      { id: product.id, codes: ['2001', '2002'], ...details },
      { catalog, photos }
    )
    expect(group.photo).toBe(`${product.id}.png`)
    expect(await readPhoto(`${product.id}.png`)).toBe('photo')
    expect(await exists(path.join(photos, '2001.png'))).toBe(false)

    const single = await productModel.save(
      database,
      { id: product.id, codes: ['2002'], ...details },
      { catalog, photos }
    )
    expect(single.photo).toBe('2002.png')
    expect(await readPhoto('2002.png')).toBe('photo')
  })

  test('removes the old file when a new photo gets another name', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['2001'], 'Alcatra', { photo: '2001.png' })
    await writeFile(path.join(photos, '2001.png'), 'photo')

    const saved = await productModel.save(
      database,
      {
        id: product.id,
        codes: ['2002'],
        description: 'Alcatra',
        unit: null,
        photo: { kind: 'ean', ean: EAN }
      },
      { catalog, photos }
    )

    expect(saved.photo).toBe('2002.png')
    expect(await exists(path.join(photos, '2001.png'))).toBe(false)
  })

  test('drops a photo missing from the disk instead of keeping a broken one', async () => {
    const { database, catalog, photos, addProduct } = await setup()
    const product = addProduct(['2001'], 'Alcatra', { photo: '2001.png' })

    const saved = await productModel.save(
      database,
      {
        id: product.id,
        codes: ['2002'],
        description: 'Alcatra',
        unit: null
      },
      { catalog, photos }
    )

    expect(saved.photo).toBe(null)
  })
})

describe('saveVoiceText', () => {
  test('changes only the voice text, and clears it when blank', async () => {
    const { database, addProduct } = await setup()
    const product = addProduct(['2', '1'], 'Arroz', { unit: '1 kg' })

    const saved = productModel.saveVoiceText(database, {
      id: product.id,
      voiceText: ' Arrôz '
    })

    expect(saved).toEqual({ ...product, voiceText: 'Arrôz' })
    expect(productModel.findById(database, product.id)).toEqual(saved)
    expect(
      productModel.saveVoiceText(database, { id: product.id, voiceText: '  ' })
        .voiceText
    ).toBe(null)
  })

  test('refuses a product that is gone', async () => {
    const { database } = await setup()

    expect(() =>
      productModel.saveVoiceText(database, {
        id: randomUUID(),
        voiceText: 'Arroz'
      })
    ).toThrow(AppError)
  })
})

describe('list', () => {
  test('searches the name ignoring case and any code by any part', async () => {
    const { database, addProduct } = await setup()
    addProduct(['1001'], 'picanha bovina')
    addProduct(['2002', '4010'], 'Alcatra')
    addProduct(['3010'], 'Fraldinha')

    const names = (query: string) => listStoreNames(database, { query })

    expect(await names('PICANHA')).toEqual(['picanha bovina'])
    expect(await names(' 01 ')).toEqual([
      'Alcatra',
      'Fraldinha',
      'picanha bovina'
    ])
    expect(await names('4010')).toEqual(['Alcatra'])
    expect(await names('')).toEqual(['Alcatra', 'Fraldinha', 'picanha bovina'])
  })

  test('searches every word in the description, unit or codes', async () => {
    const { database, addProduct } = await setup()
    addProduct(['7891'], 'Sabonete Albany', { unit: '85 g' })
    addProduct(['7892'], 'Sabonete Lux', { unit: '90 g' })
    addProduct(['7893'], 'Papel Higiênico Velud', { unit: '12/30m' })

    const names = (query: string) => listStoreNames(database, { query })
    expect(await names('sabonete ALBANY')).toEqual(['Sabonete Albany'])
    expect(await names('90 g')).toEqual(['Sabonete Lux'])
    expect(await names('higienico 12/30m')).toEqual(['Papel Higiênico Velud'])
    expect(await names('velud 7891')).toEqual([])
  })

  test('returns each product with its codes', async () => {
    const { database, addProduct } = await setup()
    const product = addProduct(['2002', '2001'], 'Sabonete')

    expect(await listStoreProducts(database)).toEqual([product])
  })

  test('searches and sorts the name ignoring accents and cedilla', async () => {
    const { database, addProduct } = await setup()
    addProduct(['1'], 'Pão Francês')
    addProduct(['2'], 'pão de queijo')
    addProduct(['3'], 'Açúcar Cristal')
    addProduct(['4'], 'Ágata Azeite')
    addProduct(['5'], 'Batata')

    const names = (query: string) => listStoreNames(database, { query })

    expect(await names('pao')).toEqual(['pão de queijo', 'Pão Francês'])
    expect(await names('PÃO DE')).toEqual(['pão de queijo'])
    expect(await names('acucar')).toEqual(['Açúcar Cristal'])
    expect(await names('ÇÚ')).toEqual(['Açúcar Cristal'])
    expect(await names('')).toEqual([
      'Açúcar Cristal',
      'Ágata Azeite',
      'Batata',
      'pão de queijo',
      'Pão Francês'
    ])
  })

  test('takes % and _ in the query literally', async () => {
    const { database, addProduct } = await setup()
    addProduct(['1'], 'Desconto 50%')
    addProduct(['2'], 'Arroz 5 kg')

    expect(await listStoreNames(database, { query: '50%' })).toEqual([
      'Desconto 50%'
    ])
    await expect(listStore(database, { query: '_' })).resolves.toMatchObject({
      total: 0
    })
  })

  test('pages the products and keeps the page within range', async () => {
    const { database, addProduct } = await setup()
    for (let index = 0; index <= PRODUCTS_PAGE_SIZE; index++) {
      addProduct([String(index)], `Produto ${String(index).padStart(3, '0')}`)
    }

    const first = await listStore(database)
    expect(first).toMatchObject({ total: 51, page: 1, pageCount: 2 })
    expect(first.products).toHaveLength(PRODUCTS_PAGE_SIZE)

    const last = await listStore(database, { page: 2 })
    expect(last.products.map(({ codes }) => codes)).toEqual([['50']])
    await expect(listStore(database, { page: 9 })).resolves.toMatchObject({
      page: 2
    })
    await expect(listStore(database, { page: NaN })).resolves.toMatchObject({
      page: 1
    })
    await expect(listStore(database, { page: -1 })).resolves.toMatchObject({
      page: 1
    })
  })

  test('answers one empty page when nothing matches', async () => {
    const { database } = await setup()

    expect(await listStore(database, { query: 'picanha', page: 3 })).toEqual({
      products: [],
      total: 0,
      page: 1,
      pageCount: 1
    })
  })
})

describe('list with the catalog', () => {
  const OTHER_EAN = '7891000053508'
  const EXTRA_EAN = '7891000100110'

  test('sorts the store and the catalog products together by name', async () => {
    const { database, catalog, addProduct } = await setup()
    addProduct(['1001'], 'Arroz')
    addProduct(['2002'], 'Macarrão')

    expect(await describeItems(database, catalog)).toEqual([
      'store: Arroz',
      'catalog: Leite Condensado Moça',
      'store: Macarrão'
    ])
  })

  test('brings every code of a catalog product', async () => {
    const { database, catalog } = await setup()
    await writeFile(
      path.join(catalog, `${OTHER_EAN}.json`),
      JSON.stringify({
        ...catalogProduct,
        description: 'Creme de Leite',
        codes: [EXTRA_EAN]
      })
    )

    const { items } = await productModel.list(database, {}, { catalog })
    expect(items[0]).toEqual({
      origin: 'catalog',
      product: {
        ean: OTHER_EAN,
        codes: [OTHER_EAN, EXTRA_EAN],
        description: 'Creme de Leite',
        brand: null,
        unit: catalogProduct.unit
      }
    })
  })

  test('lists only the store products the store still has to send to the catalog', async () => {
    const { database, catalog, addProduct } = await setup()
    const outside = addProduct(['2001'], 'Pão Francês')
    addProduct(['2002'], 'Picanha')

    expect(
      await describeItems(database, catalog, {
        filter: 'outside-catalog',
        catalogExportIds: new Set([outside.id])
      })
    ).toEqual(['store: Pão Francês'])
  })

  test('leaves out a catalog product the store saved under any of its codes', async () => {
    const { database, catalog, addProduct } = await setup()
    await writeFile(
      path.join(catalog, `${OTHER_EAN}.json`),
      JSON.stringify({
        ...catalogProduct,
        description: 'Creme de Leite',
        codes: [EXTRA_EAN]
      })
    )
    addProduct([EAN], 'Leite Moça')
    addProduct([EXTRA_EAN, '55'], 'Creme de Leite Nestlé')

    expect(await describeItems(database, catalog)).toEqual([
      'store: Creme de Leite Nestlé',
      'store: Leite Moça'
    ])
  })

  test('searches the catalog by every word in the description, unit or codes', async () => {
    const { database, catalog, addProduct } = await setup()
    addProduct(['1001'], 'Leite Integral')

    const search = (query: string) =>
      describeItems(database, catalog, { query })
    expect(await search('LEITE')).toEqual([
      'catalog: Leite Condensado Moça',
      'store: Leite Integral'
    ])
    expect(await search('condensádo')).toEqual([
      'catalog: Leite Condensado Moça'
    ])
    expect(await search('0100 ')).toEqual(['catalog: Leite Condensado Moça'])
    expect(await search('moca 395')).toEqual(['catalog: Leite Condensado Moça'])
    expect(await search('leite moça 1 kg')).toEqual([])
  })

  test('keeps to one origin when filtered', async () => {
    const { database, catalog, addProduct } = await setup()
    addProduct(['1001'], 'Arroz')

    expect(await describeItems(database, catalog, { filter: 'store' })).toEqual(
      ['store: Arroz']
    )
    expect(
      await describeItems(database, catalog, { filter: 'catalog' })
    ).toEqual(['catalog: Leite Condensado Moça'])
  })
})

describe('search', () => {
  test('matches every word in the description, unit or codes ignoring accents', async () => {
    const { database, addProduct } = await setup()
    addProduct(['7891', '7893'], 'Sabonete Erva-Doce Albany', { unit: '85 g' })
    addProduct(['7892'], 'Sabonete Aveia', { brand: 'Lux', unit: '85 g' })
    addProduct(['ab-1'], 'Pão Francês')

    const names = (query: string) =>
      productModel
        .search(database, query)
        .map((product) => getProductName(product))

    expect(await names('aveia lux')).toEqual(['Sabonete Aveia Lux'])
    expect(await names('sabonete')).toEqual([
      'Sabonete Aveia Lux',
      'Sabonete Erva-Doce Albany'
    ])
    expect(await names('SABONETE  albany')).toEqual([
      'Sabonete Erva-Doce Albany'
    ])
    expect(await names('85 G')).toEqual([
      'Sabonete Aveia Lux',
      'Sabonete Erva-Doce Albany'
    ])
    expect(await names('7893')).toEqual(['Sabonete Erva-Doce Albany'])
    expect(await names('AB-1')).toEqual(['Pão Francês'])
    expect(await names('pao frances')).toEqual(['Pão Francês'])
    expect(await names('pao albany')).toEqual([])
    expect(await names('  ')).toEqual([])
  })

  test('takes % and _ literally and stops at the limit', async () => {
    const { database, addProduct } = await setup()
    for (let index = 0; index < 3; index++) {
      addProduct([String(index)], `Produto ${index}`)
    }

    expect(productModel.search(database, '%')).toEqual([])
    expect(productModel.search(database, '_')).toEqual([])
    expect(
      productModel
        .search(database, 'produto', { limit: 2 })
        .map(({ description }) => description)
    ).toEqual(['Produto 0', 'Produto 1'])
  })
})

const addPages = (
  database: Awaited<ReturnType<typeof setup>>['database'],
  productIds: string[]
) => {
  database
    .insert(offers)
    .values({ id: 1, highlightTitle: '', highlightMessage: '' })
    .onConflictDoNothing()
    .run()
  for (const productId of productIds) {
    const page = database
      .insert(offerPages)
      .values({
        position: database.$count(offerPages),
        templateId: 'mercado',
        layout: 4
      })
      .returning()
      .get()
    database
      .insert(offerPageItems)
      .values({ pageId: page.id, position: 0, productId, priceInCents: 100 })
      .run()
  }
}

describe('remove', () => {
  test('deletes the product, its codes and its photo', async () => {
    const { database, photos, addProduct } = await setup()
    const product = addProduct([EAN, '2001'], 'Leite', {
      photo: `${EAN}.png`
    })
    const other = addProduct(['2001'], 'Picanha')
    await writeFile(path.join(photos, `${EAN}.png`), 'image')

    expect(await productModel.remove(database, product.id, { photos })).toEqual(
      {
        status: 'deleted'
      }
    )
    expect(await listStoreProducts(database)).toEqual([other])
    expect(database.select().from(productCodes).all()).toEqual([
      { productId: other.id, code: '2001' }
    ])
    expect(await exists(path.join(photos, `${EAN}.png`))).toBe(false)
  })

  test('deletes a product without a photo', async () => {
    const { database, photos, addProduct } = await setup()
    const product = addProduct(['1234'], 'Picanha')

    expect(await productModel.remove(database, product.id, { photos })).toEqual(
      {
        status: 'deleted'
      }
    )
    expect(database.select().from(products).all()).toEqual([])
  })

  test('refuses a product used in the offer', async () => {
    const { database, photos, addProduct, readPhoto } = await setup()
    const product = addProduct([EAN], 'Leite', { photo: `${EAN}.png` })
    const other = addProduct(['1234'], 'Picanha')
    await writeFile(path.join(photos, `${EAN}.png`), 'image')
    addPages(database, [other.id, product.id])

    expect(await productModel.remove(database, product.id, { photos })).toEqual(
      {
        status: 'in-use'
      }
    )
    expect(database.select().from(products).all()).toHaveLength(2)
    expect(await readPhoto(`${EAN}.png`)).toBe('image')
  })

  test('rejects an id that is not a UUID', async () => {
    const { database, photos } = await setup()

    await expect(
      productModel.remove(database, '../logo', { photos })
    ).rejects.toThrow()
  })
})

const readItems = (database: Awaited<ReturnType<typeof setup>>['database']) =>
  database
    .select({
      pageId: offerPageItems.pageId,
      position: offerPageItems.position,
      productId: offerPageItems.productId
    })
    .from(offerPageItems)
    .orderBy(offerPageItems.pageId, offerPageItems.position)
    .all()

describe('merge', () => {
  test('moves every code to the kept product and deletes the others', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda Albany')
    const merged = addProduct(['2002', '2003'], 'Sabonete erva-doce')
    const other = addProduct(['2002'], 'Sabonete erva-doce avulso')

    const saved = await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [merged.id] },
      { photos }
    )

    expect(saved).toEqual({ ...kept, codes: ['2001', '2002', '2003'] })
    expect(await listStoreProducts(database)).toEqual([other, saved])
  })

  test('refuses a set of codes that another product already has', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda')
    const merged = addProduct(['2002'], 'Sabonete erva-doce')
    const group = addProduct(['2001', '2002'], 'Sabonete')
    const input = { keepId: kept.id, mergedIds: [merged.id] }

    expect(() => productModel.previewMerge(database, input)).toThrow(AppError)
    await expect(
      productModel.merge(database, input, { photos })
    ).rejects.toThrow(AppError)
    expect(await listStoreProducts(database)).toEqual([group, merged, kept])
  })

  test('accepts a merged group with the same set of codes', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda')
    const group = addProduct(['2001', '2002'], 'Sabonete')

    const saved = await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [group.id] },
      { photos }
    )

    expect(await listStoreProducts(database)).toEqual([saved])
    expect(saved.codes).toEqual(['2001', '2002'])
  })

  test('points the offer items to the kept product, once per page', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda')
    const merged = addProduct(['2002'], 'Sabonete erva-doce')
    const other = addProduct(['3001'], 'Picanha')
    addPages(database, [merged.id, other.id])
    const [first, second] = database.select().from(offerPages).all()
    database
      .insert(offerPageItems)
      .values([
        { pageId: first!.id, position: 1, productId: kept.id, priceInCents: 1 },
        {
          pageId: second!.id,
          position: 1,
          productId: merged.id,
          priceInCents: 1
        }
      ])
      .run()

    await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [merged.id] },
      { photos }
    )

    expect(readItems(database)).toEqual([
      { pageId: first!.id, position: 0, productId: kept.id },
      { pageId: second!.id, position: 0, productId: other.id },
      { pageId: second!.id, position: 1, productId: kept.id }
    ])
  })

  test('gives the offer a new version only when its items change (#169)', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda')
    const merged = addProduct(['2002'], 'Sabonete erva-doce')
    const apart = addProduct(['2003'], 'Sabonete aloe')
    addPages(database, [merged.id])
    const readVersion = () =>
      database.select({ updatedAt: offers.updatedAt }).from(offers).get()
        ?.updatedAt
    const opened = readVersion()

    await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [apart.id] },
      { photos }
    )
    expect(readVersion()).toEqual(opened)

    await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [merged.id] },
      { photos }
    )
    expect(readVersion()?.getTime()).toBeGreaterThan(opened?.getTime() ?? 0)
  })

  test('removes the merged photos and renames the kept one to its id', async () => {
    const { database, photos, addProduct, readPhoto } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda', {
      photo: '2001.png'
    })
    const merged = addProduct(['2002'], 'Sabonete erva-doce', {
      photo: '2002.png'
    })
    await writeFile(path.join(photos, '2001.png'), 'kept')
    await writeFile(path.join(photos, '2002.png'), 'merged')

    const saved = await productModel.merge(
      database,
      { keepId: kept.id, mergedIds: [merged.id] },
      { photos }
    )

    expect(saved.photo).toBe(`${kept.id}.png`)
    expect(productModel.findById(database, kept.id)?.photo).toBe(
      `${kept.id}.png`
    )
    expect(await readPhoto(`${kept.id}.png`)).toBe('kept')
    expect(await exists(path.join(photos, '2001.png'))).toBe(false)
    expect(await exists(path.join(photos, '2002.png'))).toBe(false)
  })

  test('refuses a missing product or a merge with itself', async () => {
    const { database, photos, addProduct } = await setup()
    const kept = addProduct(['2001'], 'Sabonete lavanda')

    await expect(
      productModel.merge(
        database,
        { keepId: kept.id, mergedIds: [randomUUID()] },
        { photos }
      )
    ).rejects.toThrow(AppError)
    await expect(
      productModel.merge(
        database,
        { keepId: kept.id, mergedIds: [kept.id] },
        { photos }
      )
    ).rejects.toThrow()
  })
})

describe('previewMerge', () => {
  test('lists the codes the kept product gains and whether the offer changes', async () => {
    const { database, addProduct } = await setup()
    const kept = addProduct(['2001', '2002'], 'Sabonete')
    const merged = addProduct(['2002', '2003'], 'Sabonete erva-doce')
    const other = addProduct(['3001'], 'Picanha')
    addPages(database, [merged.id])
    addPages(database, [other.id, kept.id])

    expect(
      productModel.previewMerge(database, {
        keepId: kept.id,
        mergedIds: [merged.id]
      })
    ).toEqual({ kept, merged: [merged], codes: ['2003'], changesOffer: true })
  })
})

describe('renameOutdatedPhotos', () => {
  test('moves the photo of a group saved before #55 to its id', async () => {
    const { database, photos, addProduct, readPhoto } = await setup()
    const group = addProduct(['2001', '2002'], 'Sabonete', {
      photo: '2001.png'
    })
    const single = addProduct(['3001'], 'Picanha', { photo: '3001.png' })
    const missing = addProduct(['4001', '4002'], 'Alcatra', {
      photo: '4001.png'
    })
    await writeFile(path.join(photos, '2001.png'), 'group')
    await writeFile(path.join(photos, '3001.png'), 'single')

    await productModel.renameOutdatedPhotos(database, { photos })

    expect(productModel.findById(database, group.id)?.photo).toBe(
      `${group.id}.png`
    )
    expect(await readPhoto(`${group.id}.png`)).toBe('group')
    expect(await exists(path.join(photos, '2001.png'))).toBe(false)
    expect(productModel.findById(database, single.id)).toEqual(single)
    expect(productModel.findById(database, missing.id)).toEqual(missing)
  })
})
