import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector } from '@src/connectors/contract'
import type { PlatformOffer } from '@src/domain/repositoryOffer'

export async function listOffers(connectors: readonly Connector[]): Promise<PlatformOffer[]> {
  const offers = connectors.map(async ({ catalogKey, code }): Promise<PlatformOffer[]> => {
    if (!code) return []

    const platform = { platform: catalogKey, canReadCi: code.listFailedWorkflows !== undefined }

    try {
      const repositories = await code.listRepositories()
      return [{ ...platform, failure: null, repositories }]
    } catch (error) {
      if (!(error instanceof ConnectorError)) throw error

      return [{ ...platform, failure: error.failure, repositories: [] }]
    }
  })

  return (await Promise.all(offers)).flat()
}
