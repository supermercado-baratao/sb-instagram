import 'server-only'

import type { Database } from '@/infra/database/relations'
import { voiceService } from '@/infra/database/schema'

const VOICE_SERVICE_ID = 1

const findCurrent = (database: Database) =>
  database.select().from(voiceService).get()

const write = (
  database: Database,
  fields: Omit<typeof voiceService.$inferInsert, 'id'>
) => {
  database
    .insert(voiceService)
    .values({ id: VOICE_SERVICE_ID, ...fields })
    .onConflictDoUpdate({ target: voiceService.id, set: fields })
    .run()
}

export const voiceRepo = {
  findCurrent,
  write
}
