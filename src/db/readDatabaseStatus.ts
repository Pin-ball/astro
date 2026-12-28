import type { Database } from './client'
import { errorCode } from './errorCode'

export type DatabaseStatus =
  { state: 'unconfigured' } | { state: 'failed'; code: string } | { state: 'ready' }

export async function readDatabaseStatus(database: Database | undefined): Promise<DatabaseStatus> {
  if (!database) return { state: 'unconfigured' }

  try {
    await database.query(
      database.raw.sql`show server_version`.returnsRow({ server_version: 'pg/text@1' }).build(),
    )

    return { state: 'ready' }
  } catch (error) {
    const code = errorCode(error)
    console.error('Database query failed', code)
    return { state: 'failed', code }
  }
}
