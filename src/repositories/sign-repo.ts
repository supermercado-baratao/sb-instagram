import 'server-only'

import type { Database } from '@/infra/database/relations'
import { priceSigns } from '@/infra/database/schema'

type Connection =
  Database | Parameters<Parameters<Database['transaction']>[0]>[0]

const SIGN_LIST_ID = 1

const findCurrent = (database: Connection) =>
  database.select().from(priceSigns).get()

const write = (database: Connection, content: unknown, updatedAt: Date) => {
  const fields = { content, updatedAt }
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
