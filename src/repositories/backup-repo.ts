import 'server-only'

import { count, sql } from 'drizzle-orm'
import type { SQLiteTable } from 'drizzle-orm/sqlite-core'

import type { Database } from '@/infra/database/relations'
import {
  backgroundTracks,
  brand,
  fonts,
  generations,
  notice,
  offerPageItems,
  offerPages,
  priceSigns,
  products,
  pronunciations
} from '@/infra/database/schema'

const countRows = (database: Database, table: SQLiteTable) =>
  database.select({ count: count() }).from(table).get()?.count ?? 0

// What a restore replaces, so the store compares it with the backup before confirming
const summarize = (database: Database) => ({
  brandName:
    database.select({ name: brand.name }).from(brand).get()?.name ?? null,
  productCount: countRows(database, products),
  offerPageCount: countRows(database, offerPages),
  offerProductCount: countRows(database, offerPageItems),
  generationCount: countRows(database, generations),
  pronunciationCount: countRows(database, pronunciations),
  signCount:
    database
      .select({
        count: sql<number>`json_array_length(${priceSigns.content}, '$.signs')`
      })
      .from(priceSigns)
      .get()?.count ?? 0,
  fontCount: countRows(database, fonts),
  trackCount: countRows(database, backgroundTracks),
  noticeTitle:
    database
      .select({
        title: sql<unknown>`iif(json_extract(${notice.content}, '$.kind') = 'greeting', json_extract(${notice.content}, '$.greeting.title'), json_extract(${notice.content}, '$.title'))`
      })
      .from(notice)
      .get()?.title ?? null
})

export const backupRepo = {
  summarize
}
