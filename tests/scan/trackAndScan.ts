import type { ConnectorError } from '@src/connectors/ConnectorError'
import type { SecuritySources } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { startScan } from '@src/db/scans'
import type { ScanSources } from '@src/scan/runStep'
import { runStep } from '@src/scan/runStep'
import { trackRepositories } from '@src/scan/trackRepositories'
import type { FakeRepository } from './createFakePlatform'
import { createFakePlatform } from './createFakePlatform'
import { SAFE } from './fakeSecurity'

async function scanAll(database: DatabaseSession, sources: ScanSources): Promise<string> {
  const scanId = await startScan(database, [])
  while (await runStep(database, sources, scanId));

  return scanId
}

export async function trackAndScan(
  database: DatabaseSession,
  repositories: readonly FakeRepository[],
  security: SecuritySources = SAFE,
  tokenExpiry: Date | null | ConnectorError = null,
): Promise<() => Promise<string>> {
  const connectors = [createFakePlatform(repositories, tokenExpiry)]
  const externalIds = repositories.map(({ externalId }) => externalId)
  await trackRepositories(database, connectors, [{ platform: 'gitlab', externalIds }])
  const sources = { connectors, security }
  await scanAll(database, sources)

  return () => scanAll(database, sources)
}
