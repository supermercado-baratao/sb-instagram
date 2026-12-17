import 'server-only'

import type { Database } from '@/infra/database/relations'
import { notice } from '@/infra/database/schema'

type Connection =
  Database | Parameters<Parameters<Database['transaction']>[0]>[0]

const NOTICE_ID = 1

const findCurrent = (database: Connection) =>
  database.select().from(notice).get()

const write = (database: Connection, content: unknown, updatedAt: Date) => {
  const fields = { content, updatedAt }
  database
    .insert(notice)
    .values({ id: NOTICE_ID, ...fields })
    .onConflictDoUpdate({ target: notice.id, set: fields })
    .run()
}

export const noticeRepo = {
  findCurrent,
  write
}
