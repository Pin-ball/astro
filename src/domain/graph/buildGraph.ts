import type { ProductionState } from '@src/domain/deployment'
import { describeProduction } from '@src/domain/deployment'
import type { LinkEnvironment } from '@src/domain/link'
import { activeLinks } from '@src/domain/link'
import type { Project } from '@src/domain/project'
import { countOpenQuestions, isHosted, projectLook } from '@src/domain/project'
import type { ProjectLook } from '@src/domain/projectLook'
import type { ServiceSummary } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import { affectedProjectIds } from './impact'

export type GraphProject = Pick<Project, 'id' | 'name' | 'state'> & {
  readonly look: ProjectLook
  readonly isHosted: boolean
  readonly production: ProductionState | null
  readonly openQuestionCount: number
}

export type GraphService = ServiceSummary & { readonly projectCount: number }

export type GraphLink = {
  readonly projectId: string
  readonly serviceId: string
  readonly usages: readonly Usage[]
  readonly environments: readonly LinkEnvironment[]
  readonly isToCheck: boolean
}

export type Graph = {
  readonly projects: readonly GraphProject[]
  readonly services: readonly GraphService[]
  readonly links: readonly GraphLink[]
}

type SourceProject = Pick<
  Project,
  'id' | 'name' | 'state' | 'kind' | 'color' | 'repositories' | 'links' | 'questions'
>

function mergeUsages(usages: Iterable<Usage | null>): Usage[] {
  const found = new Set(usages)

  return USAGES.filter((usage) => found.has(usage))
}

function linkServices({ id, links }: SourceProject): GraphLink[] {
  const linksByService = Map.groupBy(activeLinks(links), ({ service }) => service.id)

  return [...linksByService].map(([serviceId, serviceLinks]) => ({
    projectId: id,
    serviceId,
    usages: mergeUsages(serviceLinks.map(({ usage }) => usage.value)),
    environments: serviceLinks.flatMap(({ environment }) => environment.value ?? []),
    isToCheck: serviceLinks.some(
      ({ usage, missingSince }) => usage.value === null || missingSince !== null,
    ),
  }))
}

function listServices(projects: readonly SourceProject[], links: readonly GraphLink[]) {
  const services = new Map(
    projects.flatMap((project) =>
      activeLinks(project.links).map(({ service }) => [service.id, service]),
    ),
  )

  return [...services.values()].map(({ id, catalogKey, name, usages }): GraphService => {
    const knownUsages = mergeUsages(
      links.filter(({ serviceId }) => serviceId === id).flatMap((link) => link.usages),
    )

    return {
      id,
      catalogKey,
      name,
      usages: knownUsages.length > 0 ? knownUsages : usages,
      projectCount: affectedProjectIds({ links }, id).length,
    }
  })
}

export function buildGraph(allProjects: readonly SourceProject[]): Graph {
  const projects = allProjects.filter(({ state }) => state !== 'archived')
  const links = projects.flatMap(linkServices)

  return {
    projects: projects.map((project) => ({
      id: project.id,
      name: project.name,
      state: project.state,
      look: projectLook(project),
      isHosted: isHosted(project),
      production:
        describeProduction(project.repositories) ??
        (isHosted(project) ? { kind: 'unknown' } : null),
      openQuestionCount: countOpenQuestions([project]),
    })),
    services: listServices(projects, links),
    links,
  }
}

export function filterGraph(graph: Graph, chosenUsages: readonly string[]): Graph {
  if (chosenUsages.length === 0) return graph

  const serviceUsages = new Map(graph.services.map(({ id, usages }) => [id, usages]))
  const links = graph.links.filter(({ serviceId, usages }) => {
    const shownUsages = usages.length > 0 ? usages : (serviceUsages.get(serviceId) ?? [])

    return shownUsages.some((usage) => chosenUsages.includes(usage))
  })
  const linkedIds = new Set(links.flatMap(({ projectId, serviceId }) => [projectId, serviceId]))

  return {
    projects: graph.projects.filter(({ id }) => linkedIds.has(id)),
    services: graph.services.filter(({ id }) => linkedIds.has(id)),
    links,
  }
}
