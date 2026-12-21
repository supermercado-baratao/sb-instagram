import 'server-only'

import { asc, eq } from 'drizzle-orm'

import type { Database } from '@/infra/database/relations'
import { backgroundTracks } from '@/infra/database/schema'

type TrackRow = typeof backgroundTracks.$inferInsert

// Shortest first, the order the commercial tries them in
const list = (database: Database) =>
  database
    .select()
    .from(backgroundTracks)
    .orderBy(asc(backgroundTracks.durationMs), asc(backgroundTracks.name))
    .all()

const findById = (database: Database, id: string) =>
  database
    .select()
    .from(backgroundTracks)
    .where(eq(backgroundTracks.id, id))
    .get()

const insert = (database: Database, row: TrackRow) => {
  database.insert(backgroundTracks).values(row).run()
}

const update = (
  database: Database,
  id: string,
  fields: Pick<TrackRow, 'name' | 'introMs'>
) =>
  database
    .update(backgroundTracks)
    .set(fields)
    .where(eq(backgroundTracks.id, id))
    .run().changes > 0

const remove = (database: Database, id: string) => {
  database.delete(backgroundTracks).where(eq(backgroundTracks.id, id)).run()
}

export const trackRepo = {
  list,
  findById,
  insert,
  update,
  remove
}
