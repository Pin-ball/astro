import { compareNames } from '@src/domain/compareNames'
import type { Usage } from '@src/domain/usage'
import type { Graph, GraphProject, GraphService } from './buildGraph'
import { affectedProjectIds, usedServiceIds } from './impact'

const PROJECT_GROUPS = ['hosted', 'unhosted', 'paused'] as const

export type ProjectGroup = (typeof PROJECT_GROUPS)[number]

export type GraphGroup<Key extends string, Item> = {
  readonly key: Key
  readonly items: readonly Item[]
}

export type GraphArrangement = {
  readonly upstream: readonly GraphGroup<Usage, GraphService>[]
  readonly projects: readonly GraphGroup<ProjectGroup, GraphProject>[]
  readonly downstream: readonly GraphGroup<Usage, GraphService>[]
}

const UPSTREAM_USAGES: readonly Usage[] = ['repository', 'hosting', 'domain']
const ORDERING_PASSES = 6

function average(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length
}

function mainUsage({ usages: [usage = 'other'] }: Pick<GraphService, 'usages'>): Usage {
  return usage
}

function projectGroup({ state, isHosted }: GraphProject): ProjectGroup {
  if (state === 'paused') return 'paused'

  return isHosted ? 'hosted' : 'unhosted'
}

function isUpstream(service: Pick<GraphService, 'usages'>): boolean {
  return UPSTREAM_USAGES.includes(mainUsage(service))
}

function averageRank(
  ids: readonly string[],
  neighbors: readonly { readonly id: string }[],
): number {
  if (ids.length === 0) return Number.MAX_SAFE_INTEGER

  return average(ids.map((id) => neighbors.findIndex((neighbor) => neighbor.id === id)))
}

function orderServices(
  graph: Graph,
  services: readonly GraphService[],
  projects: readonly GraphProject[],
): GraphService[] {
  const ranks = new Map(
    services.map(({ id }) => [id, averageRank(affectedProjectIds(graph, id), projects)]),
  )
  const rankOf = ({ id }: GraphService): number => ranks.get(id) ?? 0
  const groups = [...Map.groupBy(services, mainUsage).values()].map((items) => ({
    items: items.toSorted((first, second) => rankOf(first) - rankOf(second)),
    rank: average(items.map(rankOf)),
  }))

  return groups.toSorted((first, second) => first.rank - second.rank).flatMap(({ items }) => items)
}

function orderProjects(
  graph: Graph,
  projects: readonly GraphProject[],
  services: readonly GraphService[],
): GraphProject[] {
  const serviceIds = new Set(services.map(({ id }) => id))
  const ranks = new Map(
    projects.map(({ id }) => {
      const usedIds = usedServiceIds(graph, id).filter((serviceId) => serviceIds.has(serviceId))

      return [id, averageRank(usedIds, services)]
    }),
  )
  const rankOf = ({ id }: GraphProject): number => ranks.get(id) ?? 0

  return projects.toSorted(
    (first, second) =>
      PROJECT_GROUPS.indexOf(projectGroup(first)) - PROJECT_GROUPS.indexOf(projectGroup(second)) ||
      rankOf(first) - rankOf(second),
  )
}

function groupBy<Key extends string, Item>(
  items: readonly Item[],
  keyOf: (item: Item) => Key,
): GraphGroup<Key, Item>[] {
  return [...Map.groupBy(items, keyOf)].map(([key, groupedItems]) => ({ key, items: groupedItems }))
}

export function arrangeGraph(graph: Graph): GraphArrangement {
  let projects = graph.projects.toSorted(compareNames)
  let downstream = graph.services.filter((service) => !isUpstream(service)).toSorted(compareNames)

  for (let pass = 0; pass < ORDERING_PASSES; pass += 1) {
    downstream = orderServices(graph, downstream, projects)
    projects = orderProjects(graph, projects, downstream)
  }

  const upstream = orderServices(
    graph,
    graph.services.filter(isUpstream).toSorted(compareNames),
    projects,
  )

  return {
    upstream: groupBy(upstream, mainUsage),
    projects: groupBy(projects, projectGroup),
    downstream: groupBy(downstream, mainUsage),
  }
}
