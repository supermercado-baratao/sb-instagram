import 'server-only'

import type { Database } from '@/infra/database/relations'
import { priceSigns } from '@/infra/database/schema'

const SIGN_LIST_ID = 1

const findCurrent = (database: Database) =>
  database.select().from(priceSigns).get()

const write = (database: Database, content: unknown) => {
  const fields = { content, updatedAt: new Date() }
  database
    .insert(priceSigns)
    .values({ id: SIGN_LIST_ID, ...fields })
    .onConflictDoUpdate({ target: priceSigns.id, set: fields })
    .run()
}

export const signRepo = {
  findCurrent,
  write
}
