import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector } from '@src/connectors/contract'
import type { PlatformOffer } from '@src/domain/repositoryOffer'

export async function listOffers(connectors: readonly Connector[]): Promise<PlatformOffer[]> {
  const offers = connectors.map(async ({ catalogKey, code }): Promise<PlatformOffer[]> => {
    if (!code) return []

    try {
      const repositories = await code.listRepositories()
      return [{ platform: catalogKey, failure: null, repositories }]
    } catch (error) {
      if (!(error instanceof ConnectorError)) throw error

      return [{ platform: catalogKey, failure: error.failure, repositories: [] }]
    }
  })

  return (await Promise.all(offers)).flat()
}
