import { execFileSync } from 'node:child_process'
import type { TestProject } from 'vitest/node'

export default function migrateTestDatabase({ config }: TestProject): void {
  const databaseUrl = config.env['TEST_DATABASE_URL'] ?? ''

  execFileSync(
    'node_modules/.bin/prisma',
    ['db', 'migrate', '--config', '.config/prisma.config.ts', '--db', databaseUrl],
    { stdio: 'pipe' },
  )
}
