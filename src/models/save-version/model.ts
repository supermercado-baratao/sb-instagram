import 'server-only'

import { SaveConflictError } from '@/infra/errors'

import {
  getNextVersion,
  isStaleVersion,
  type SaveVersion
} from './save-version'
import { saveVersionSchema } from './schema'

const toVersion = (savedAt: Date | undefined): SaveVersion =>
  savedAt ? savedAt.getTime() : null

// Called inside the save's transaction, so no other save slips in between the check and the write
const check = (savedAt: Date | undefined, expected: unknown) => {
  const saved = toVersion(savedAt)
  if (isStaleVersion(saved, saveVersionSchema.parse(expected))) {
    throw new SaveConflictError(saved ?? 0)
  }
}

const next = (savedAt: Date | undefined) =>
  new Date(getNextVersion(toVersion(savedAt), Date.now()))

export const saveVersionModel = {
  toVersion,
  check,
  next
}
