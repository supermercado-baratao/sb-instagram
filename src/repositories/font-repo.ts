import 'server-only'

import { asc, eq } from 'drizzle-orm'

import type { Database } from '@/infra/database/relations'
import { fonts } from '@/infra/database/schema'

type FontRow = typeof fonts.$inferInsert

const list = (database: Database) =>
  database
    .select()
    .from(fonts)
    .orderBy(asc(fonts.name), asc(fonts.createdAt))
    .all()

const findById = (database: Database, id: string) =>
  database.select().from(fonts).where(eq(fonts.id, id)).get()

const insert = (database: Database, row: FontRow) => {
  database.insert(fonts).values(row).run()
}

const remove = (database: Database, id: string) => {
  database.delete(fonts).where(eq(fonts.id, id)).run()
}

export const fontRepo = {
  list,
  findById,
  insert,
  remove
}
