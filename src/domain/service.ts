import { isSameText } from '@src/lib/isSameText'
import { CATALOG } from './catalog'
import { compareNames } from './compareNames'
import type { ProjectLook } from './projectLook'
import type { ProjectService } from './projectService'
import { activeLinks } from './projectService'
import type { ProjectState } from './projectState'
import type { Usage } from './usage'
import { USAGES } from './usage'

export type ServiceOrigin = {
  readonly catalogKey: string | null
  readonly name: string | null
  readonly usage: Usage | null
}

export type ServiceDescription = {
  readonly catalogKey: string | null
  readonly name: string
  readonly usages: readonly Usage[]
  readonly isManual: boolean
}

export type ServiceLink = ProjectService & {
  readonly project: {
    readonly id: string
    readonly name: string
    readonly state: ProjectState
    readonly look: ProjectLook
  }
}

export type Service = ServiceDescription & {
  readonly id: string
  readonly links: readonly ServiceLink[]
}

export type ServiceSummary = Pick<Service, 'id' | 'catalogKey' | 'name' | 'usages'>

export type KnownService = Pick<ServiceDescription, 'catalogKey' | 'name' | 'usages'>

type OrderedService = Pick<ServiceDescription, 'name' | 'usages'>

type DependentLink = Pick<ServiceLink, 'isRejected'> & {
  readonly project: Pick<ServiceLink['project'], 'id' | 'state'>
}

export function describeService({ catalogKey, name, usage }: ServiceOrigin): ServiceDescription {
  if (catalogKey === null) {
    return { catalogKey, name: name ?? '', usages: usage === null ? [] : [usage], isManual: true }
  }

  const service = CATALOG.get(catalogKey) ?? { name: catalogKey, usages: [] }
  return { catalogKey, ...service, isManual: false }
}

export function describePlatform(platform: string): ServiceDescription {
  return describeService({ catalogKey: platform, name: null, usage: null })
}

export function dependentLinks<Dependent extends DependentLink>(
  links: readonly Dependent[],
): Dependent[] {
  return activeLinks(links).filter((link) => link.project.state !== 'archived')
}

export function countDependentProjects(links: readonly DependentLink[]): number {
  return new Set(dependentLinks(links).map(({ project }) => project.id)).size
}

export function summarizeService({ id, catalogKey, name, usages }: Service): ServiceSummary {
  return { id, catalogKey, name, usages }
}

export function listUsedServices<Used extends { readonly links: readonly DependentLink[] }>(
  services: readonly Used[],
): Used[] {
  return services.filter((service) => dependentLinks(service.links).length > 0)
}

function usageRank({ usages: [usage] }: OrderedService): number {
  return usage === undefined ? USAGES.length : USAGES.indexOf(usage)
}

export function compareServices(first: OrderedService, second: OrderedService): number {
  return usageRank(first) - usageRank(second) || compareNames(first, second)
}

export function listKnownServices(services: readonly ServiceDescription[]): KnownService[] {
  const catalogServices = [...CATALOG].map(([catalogKey, service]) => ({ catalogKey, ...service }))
  const manualServices = services
    .filter((service) => service.isManual)
    .map(({ catalogKey, name, usages }) => ({ catalogKey, name, usages }))

  return [...catalogServices, ...manualServices].toSorted(compareNames)
}

export function findKnownService(
  services: readonly KnownService[],
  name: string,
): KnownService | undefined {
  return services.find((service) => isSameText(service.name, name))
}
