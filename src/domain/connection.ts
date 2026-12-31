import { compareNames } from './compareNames'
import type { ConnectorFailure } from './scan'
import type { KnownService, Service } from './service'
import { dependentLinks, listKnownServices } from './service'

export type AccessTest = {
  readonly name: string | null
  readonly failure: ConnectorFailure | null
}

export type Connection = Pick<KnownService, 'catalogKey' | 'name'> & {
  readonly isConfigured: boolean
  readonly projectNames: readonly string[]
}

export function listConnections(
  services: readonly Service[],
  configuredPlatforms: ReadonlySet<string>,
): Connection[] {
  return listKnownServices(services).map(({ catalogKey, name }) => {
    const service = services.find((used) => used.catalogKey === catalogKey && used.name === name)
    const projectNames = dependentLinks(service?.links ?? [])
      .map(({ project }) => project)
      .toSorted(compareNames)
      .map((project) => project.name)

    return {
      catalogKey,
      name,
      isConfigured: catalogKey !== null && configuredPlatforms.has(catalogKey),
      projectNames: [...new Set(projectNames)],
    }
  })
}
