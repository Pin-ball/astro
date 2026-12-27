import type { Transaction } from '@src/db/client'
import { connectTestDatabase } from './connectTestDatabase'

class RollbackError extends Error {}

export function inRolledBackTransaction(
  run: (transaction: Transaction) => Promise<void>,
): () => Promise<void> {
  return async () => {
    await using database = connectTestDatabase()

    const outcome = database.transaction(async (transaction) => {
      await run(transaction)
      throw new RollbackError()
    })

    await outcome.catch((error: unknown) => {
      if (!(error instanceof RollbackError)) throw error
    })
  }
}
