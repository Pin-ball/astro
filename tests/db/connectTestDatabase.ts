import type { Database } from '@src/db/client'
import { connectDatabase } from '@src/db/client'

export function connectTestDatabase(): Database {
  return connectDatabase(process.env['TEST_DATABASE_URL'] ?? '')
}
