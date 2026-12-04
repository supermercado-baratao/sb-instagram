import 'server-only'

import type { Database } from '@/infra/database/relations'
import { notice } from '@/infra/database/schema'

const NOTICE_ID = 1

const findCurrent = (database: Database) => database.select().from(notice).get()

const write = (database: Database, content: unknown) => {
  const fields = { content, updatedAt: new Date() }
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
