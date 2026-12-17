// @vitest-environment node
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { expect, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { notice } from '@/infra/database/schema'
import { SaveConflictError } from '@/infra/errors'

import { noticeModel } from './model'
import { getInitialNotice, type NoticeContent } from './notice'

const setup = () => {
  const database = drizzle({ client: new Database(':memory:'), relations })
  migrate(database, { migrationsFolder })
  return database
}

const NOTICE: NoticeContent = {
  ...getInitialNotice('2026-12-01'),
  format: 'story',
  theme: 'store',
  templateId: 'principal',
  title: 'Funcionamento no Ano Novo'
}

test('has no notice until the first save', () => {
  expect(noticeModel.findCurrent(setup())).toBeUndefined()
})

test('finds the saved notice and replaces it on the next save', () => {
  const database = setup()
  noticeModel.save(database, NOTICE, noticeModel.findVersion(database))
  expect(noticeModel.findCurrent(database)).toEqual(NOTICE)

  const changed = { ...NOTICE, days: NOTICE.days.slice(0, 1) }
  noticeModel.save(database, changed, noticeModel.findVersion(database))
  expect(noticeModel.findCurrent(database)).toEqual(changed)
  expect(database.select().from(notice).all()).toHaveLength(1)
})

test('refuses a save made from a notice another save replaced (#169)', () => {
  const database = setup()
  const { version: opened } = noticeModel.save(database, NOTICE, null)
  const changed = { ...NOTICE, title: 'Natal' }
  const { version: savedAt } = noticeModel.save(database, changed, opened)

  expect(savedAt).toBeGreaterThan(opened ?? 0)
  expect(() => noticeModel.save(database, NOTICE, opened)).toThrow(
    new SaveConflictError(savedAt ?? 0)
  )
  expect(() => noticeModel.save(database, NOTICE, null)).toThrow(
    SaveConflictError
  )
  expect(noticeModel.findCurrent(database)).toEqual(changed)
  expect(noticeModel.findVersion(database)).toBe(savedAt)
})

test('refuses a notice that breaks the schema', () => {
  const database = setup()
  expect(() =>
    noticeModel.save(
      database,
      { ...NOTICE, theme: 'carnaval' },
      noticeModel.findVersion(database)
    )
  ).toThrow()
  expect(noticeModel.findCurrent(database)).toBeUndefined()
})

test('opens a stored notice the schema no longer reads as none', () => {
  const database = setup()
  database
    .insert(notice)
    .values({ id: 1, content: { title: 1 }, updatedAt: new Date() })
    .run()
  expect(noticeModel.findCurrent(database)).toBeUndefined()
})
