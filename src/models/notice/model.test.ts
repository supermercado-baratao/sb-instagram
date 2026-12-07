// @vitest-environment node
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { expect, test } from 'vitest'

import { migrationsFolder } from '@/infra/database/file'
import { relations } from '@/infra/database/relations'
import { notice } from '@/infra/database/schema'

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
  noticeModel.save(database, NOTICE)
  expect(noticeModel.findCurrent(database)).toEqual(NOTICE)

  const changed = { ...NOTICE, days: NOTICE.days.slice(0, 1) }
  noticeModel.save(database, changed)
  expect(noticeModel.findCurrent(database)).toEqual(changed)
  expect(database.select().from(notice).all()).toHaveLength(1)
})

test('refuses a notice that breaks the schema', () => {
  const database = setup()
  expect(() =>
    noticeModel.save(database, { ...NOTICE, theme: 'carnaval' })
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
