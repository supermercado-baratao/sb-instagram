// An error the store can act on: its message is shown as it is, so it's written for the store
// (pt-BR) and says what to do next
export class AppError extends Error {
  readonly name = 'AppError'
}

// Another save reached the record after the form opened it (#169), so this one would undo it.
// savedAt is that save's time, which the client formats, since the container's clock runs in UTC
export class SaveConflictError extends Error {
  readonly name = 'SaveConflictError'

  constructor(readonly savedAt: number) {
    super('The record was saved after the form opened it')
  }
}
