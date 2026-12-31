import { CATALOG } from './catalog'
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
  readonly isDisabled: boolean
  readonly projectNames: readonly string[]
}

type PlatformSets = {
  readonly configured: ReadonlySet<string>
  readonly disabled: ReadonlySet<string>
}

export function canBeDisabled(platform: string): boolean {
  const usages = CATALOG.get(platform)?.usages ?? []

  return usages.length > 0 && !usages.includes('repository')
}

export function listConnections(
  services: readonly Service[],
  { configured, disabled }: PlatformSets,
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
      isConfigured: catalogKey !== null && configured.has(catalogKey),
      isDisabled: catalogKey !== null && disabled.has(catalogKey),
      projectNames: [...new Set(projectNames)],
    }
  })
}
