// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { describe, expect, onTestFinished, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  defaultSignFonts,
  fitLine,
  getTextInk,
  getTextWidth
} from '@/models/sign/fit-line'

import { fontModel } from './model'

// Archivo Black (SIL Open Font License), the default heavy font, so its measures can be checked
// against the fixed table
const FIXTURE = path.join(
  process.cwd(),
  'src/tests/fixtures/fonts/ArchivoBlack-Regular.ttf'
)

const setup = async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'font-'))
  const sqlite = new Database(':memory:')
  onTestFinished(async () => {
    sqlite.close()
    await rm(directory, { recursive: true, force: true })
  })
  const database = drizzle({ client: sqlite, relations })
  migrate(database, { migrationsFolder })
  const fonts = path.join(directory, 'fonts')
  return { database, fonts }
}

const fixtureFile = async (name = 'ArchivoBlack-Regular.ttf') =>
  new File([await readFile(FIXTURE)], name)

describe('fontModel.upload', () => {
  test('reads the name and the measures of the font', async () => {
    const { database, fonts } = await setup()

    const font = await fontModel.upload(database, await fixtureFile(), {
      fonts
    })

    expect(font.name).toBe('Archivo Black')
    expect(await readdir(fonts)).toEqual([font.fileName])
    expect(fontModel.list(database)).toEqual([font])
    const { heavy } = defaultSignFonts
    for (const text of ['PAPEL HIGIÊNICO', 'AÇÚCAR', 'R$ 12,99']) {
      expect(getTextWidth(text, font.metrics)).toBeCloseTo(
        getTextWidth(text, heavy),
        1
      )
    }
    const ink = getTextInk('LÍDER 700g', font.metrics)
    expect(ink.ascent).toBeCloseTo(0.885, 2)
    expect(ink.descent).toBeCloseTo(0.21, 2)
  })

  test('fits a line by the uploaded font’s own measures', async () => {
    const { database, fonts } = await setup()
    const font = await fontModel.upload(database, await fixtureFile(), {
      fonts
    })
    const box = { width: 100, height: 10 }

    const { fontSize, baseline } = fitLine('LÍDER', font.metrics, box)
    const { ascent, descent } = getTextInk('LÍDER', font.metrics)

    expect((ascent + descent) * fontSize).toBeCloseTo(box.height)
    expect(baseline).toBeCloseTo(ascent * fontSize)
  })

  test('refuses a file that isn’t a font', async () => {
    const { database, fonts } = await setup()

    await expect(
      fontModel.upload(database, new File(['texto'], 'fonte.ttf'), { fonts })
    ).rejects.toThrow(AppError)
    await expect(
      fontModel.upload(database, await fixtureFile('fonte.png'), { fonts })
    ).rejects.toThrow(AppError)
    expect(fontModel.list(database)).toEqual([])
  })

  test('refuses the same font twice', async () => {
    const { database, fonts } = await setup()
    await fontModel.upload(database, await fixtureFile(), { fonts })

    await expect(
      fontModel.upload(database, await fixtureFile(), { fonts })
    ).rejects.toThrow('A fonte Archivo Black já foi enviada.')
  })
})

test('fontModel.remove deletes the row and the file', async () => {
  const { database, fonts } = await setup()
  const font = await fontModel.upload(database, await fixtureFile(), { fonts })

  await fontModel.remove(database, font.id, { fonts })

  expect(fontModel.list(database)).toEqual([])
  expect(await readdir(fonts)).toEqual([])
  expect(await fontModel.readFile(database, font.id, { fonts })).toBeUndefined()
})
