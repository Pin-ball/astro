import type { Connector } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { startScan } from '@src/db/scans'
import { runStep } from '@src/scan/runStep'
import { trackRepositories } from '@src/scan/trackRepositories'
import type { FakeRepository } from './createFakePlatform'
import { createFakePlatform } from './createFakePlatform'

async function scanAll(
  database: DatabaseSession,
  connectors: readonly Connector[],
): Promise<string> {
  const scanId = await startScan(database)
  while (await runStep(database, connectors, scanId));

  return scanId
}

export async function trackAndScan(
  database: DatabaseSession,
  repositories: readonly FakeRepository[],
): Promise<() => Promise<string>> {
  const connectors = [createFakePlatform(repositories)]
  const externalIds = repositories.map(({ externalId }) => externalId)
  await trackRepositories(database, connectors, [{ platform: 'gitlab', externalIds }])
  await scanAll(database, connectors)

  return () => scanAll(database, connectors)
}
