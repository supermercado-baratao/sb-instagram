import 'server-only'

import type { Database } from '@/infra/database/relations'
import { storeSystem } from '@/infra/database/schema'

const STORE_SYSTEM_ID = 1

const findCurrent = (database: Database) =>
  database.select().from(storeSystem).get()

const write = (database: Database, fields: { url: string; apiKey: string }) => {
  database
    .insert(storeSystem)
    .values({ id: STORE_SYSTEM_ID, ...fields })
    .onConflictDoUpdate({ target: storeSystem.id, set: fields })
    .run()
}

const remove = (database: Database) => {
  database.delete(storeSystem).run()
}

export const storeSystemRepo = {
  findCurrent,
  write,
  remove
}
