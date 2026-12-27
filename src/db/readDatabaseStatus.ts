import type { Database } from './client'
import { errorCode } from './errorCode'

export type DatabaseStatus =
  | { state: 'unconfigured' }
  | { state: 'failed'; code: string }
  | { state: 'ready'; version: string }

export async function readDatabaseStatus(database: Database | undefined): Promise<DatabaseStatus> {
  if (!database) return { state: 'unconfigured' }

  try {
    const [row] = await database.query(
      database.raw.sql`show server_version`.returnsRow({ server_version: 'pg/text@1' }).build(),
    )
    return { state: 'ready', version: row?.server_version ?? '' }
  } catch (error) {
    const code = errorCode(error)
    console.error('Database query failed', code)
    return { state: 'failed', code }
  }
}
