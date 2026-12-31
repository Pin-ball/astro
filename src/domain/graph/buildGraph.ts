import type { ActionSummary } from '@src/domain/actionSummary'
import { summarizeByProject } from '@src/domain/actionSummary'
import type { Level, RequiredAction } from '@src/domain/attention'
import { LEVELS } from '@src/domain/attention'
import type { ProductionState } from '@src/domain/deployment'
import { describeProduction } from '@src/domain/deployment'
import type { Project } from '@src/domain/project'
import { countOpenQuestions, isHosted, projectLook } from '@src/domain/project'
import type { ProjectLook } from '@src/domain/projectLook'
import type { ServiceEnvironment } from '@src/domain/projectService'
import { activeLinks } from '@src/domain/projectService'
import {
  findWorstSeverity,
  listProductionAlerts,
  summarizeVulnerabilities,
} from '@src/domain/security'
import type { ServiceSummary } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import type { Severity } from '@src/domain/vulnerability'
import { affectedProjectIds } from './impact'

export type GraphProject = Pick<Project, 'id' | 'name' | 'state'> & {
  readonly look: ProjectLook
  readonly isHosted: boolean
  readonly production: ProductionState | null
  readonly openQuestionCount: number
  readonly toDo: ActionSummary | null
  readonly severity: Severity | null
  readonly vulnerableDependencyCount: number
}

export type GraphService = ServiceSummary & {
  readonly projectCount: number
  readonly severity: Severity | null
  readonly level: Level | null
}

export type GraphLink = {
  readonly projectId: string
  readonly serviceId: string
  readonly usages: readonly Usage[]
  readonly environments: readonly ServiceEnvironment[]
  readonly isToCheck: boolean
  readonly severity: Severity | null
  readonly level: Level | null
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

function findPackageNames(serviceLinks: SourceProject['links']): Set<string> {
  return new Set(
    serviceLinks
      .flatMap(({ evidence }) => evidence)
      .filter(({ kind }) => kind === 'package')
      .map(({ signal }) => signal),
  )
}

function findWorstLevel(levels: readonly (Level | null)[]): Level | null {
  return LEVELS.find((level) => levels.includes(level)) ?? null
}

function findLinkLevel(
  projectId: string,
  serviceLinks: SourceProject['links'],
  actions: readonly RequiredAction[],
): Level | null {
  const packageNames = findPackageNames(serviceLinks)

  return findWorstLevel(
    actions.flatMap((action): Level[] => {
      switch (action.kind) {
        case 'missingLink':
        case 'unknownUsage':
          return serviceLinks.some(({ id }) => id === action.link.id) ? [action.level] : []
        case 'dependencyUpdate':
          return action.occurrences
            .filter(({ project }) => project.id === projectId)
            .flatMap(({ dependency }) => dependency.packages)
            .filter(({ name }) => packageNames.has(name))
            .map(({ severity }) => severity)
        default:
          return []
      }
    }),
  )
}

function linkServices(project: SourceProject, actions: readonly RequiredAction[]): GraphLink[] {
  const { id, links } = project
  const alerts = listProductionAlerts(project)
  const linksByService = Map.groupBy(activeLinks(links), ({ service }) => service.id)

  function findSeverity(serviceLinks: SourceProject['links']): Severity | null {
    const packageNames = findPackageNames(serviceLinks)

    return findWorstSeverity(
      alerts.filter(({ name }) => packageNames.has(name)).map(({ severity }) => severity),
    )
  }

  return [...linksByService].map(([serviceId, serviceLinks]) => ({
    projectId: id,
    serviceId,
    usages: mergeUsages(serviceLinks.map(({ usage }) => usage.value)),
    environments: serviceLinks.flatMap(({ environment }) => environment.value ?? []),
    isToCheck: serviceLinks.some(
      ({ usage, missingSince }) => usage.value === null || missingSince !== null,
    ),
    severity: findSeverity(serviceLinks),
    level: findLinkLevel(id, serviceLinks, actions),
  }))
}

function rateService(
  links: readonly GraphLink[],
  id: string,
): Pick<GraphService, 'severity' | 'level'> {
  const serviceLinks = links.filter(({ serviceId }) => serviceId === id)

  return {
    severity: findWorstSeverity(serviceLinks.map(({ severity }) => severity)),
    level: findWorstLevel(serviceLinks.map(({ level }) => level)),
  }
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
      ...rateService(links, id),
    }
  })
}

function describeProject(project: SourceProject, toDo: ActionSummary | null): GraphProject {
  return {
    id: project.id,
    name: project.name,
    state: project.state,
    look: projectLook(project),
    isHosted: isHosted(project),
    production:
      describeProduction(project.repositories) ?? (isHosted(project) ? { kind: 'unknown' } : null),
    openQuestionCount: countOpenQuestions([project]),
    toDo,
    ...summarizeVulnerabilities(project),
  }
}

export function buildGraph(
  allProjects: readonly SourceProject[],
  actions: readonly RequiredAction[] = [],
): Graph {
  const projects = allProjects.filter(({ state }) => state !== 'archived')
  const links = projects.flatMap((project) => linkServices(project, actions))
  const summaries = summarizeByProject(actions)

  return {
    projects: projects.map((project) =>
      describeProject(project, summaries.get(project.id) ?? null),
    ),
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
    services: graph.services
      .filter(({ id }) => linkedIds.has(id))
      .map((service) => ({ ...service, ...rateService(links, service.id) })),
    links,
  }
}
