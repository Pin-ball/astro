import type { ServiceEnvironment } from '@src/domain/projectService'
import type { Usage } from '@src/domain/usage'
import type { Graph, GraphLink } from './buildGraph'
import { affectedProjectIds } from './impact'

export const HIGHLIGHTS = [
  'toDo',
  'toCheck',
  'vulnerable',
  'shared',
  'production',
  'preview',
] as const

export type Highlight = (typeof HIGHLIGHTS)[number]

export type Emphasis = {
  readonly ids: ReadonlySet<string>
  readonly links: ReadonlySet<GraphLink>
}

type HighlightedGraph = Emphasis & { readonly count: number }

const COMMON_USAGES: readonly Usage[] = ['repository', 'hosting']

function isCommonLink({ usages }: Pick<GraphLink, 'usages'>): boolean {
  return usages.length > 0 && usages.every((usage) => COMMON_USAGES.includes(usage))
}

function emphasize(links: readonly GraphLink[], otherIds: readonly string[]): Emphasis {
  const linkedIds = links.flatMap(({ projectId, serviceId }) => [projectId, serviceId])

  return { ids: new Set([...linkedIds, ...otherIds]), links: new Set(links) }
}

export function focusOn({ links }: Graph, id: string): Emphasis {
  return emphasize(
    links.filter(({ projectId, serviceId }) => projectId === id || serviceId === id),
    [id],
  )
}

function highlightToDo({ projects, links }: Graph): HighlightedGraph {
  const projectIds = projects.filter(({ toDo }) => toDo !== null).map(({ id }) => id)

  return {
    ...emphasize(
      links.filter(({ level }) => level !== null),
      projectIds,
    ),
    count: projectIds.length,
  }
}

function highlightToCheck({ projects, links }: Graph): HighlightedGraph {
  const linksToCheck = links.filter(({ isToCheck }) => isToCheck)
  const openProjects = projects.filter(({ openQuestionCount }) => openQuestionCount > 0)
  const questionCount = openProjects.reduce(
    (count, project) => count + project.openQuestionCount,
    0,
  )

  return {
    ...emphasize(
      linksToCheck,
      openProjects.map(({ id }) => id),
    ),
    count: linksToCheck.length + questionCount,
  }
}

function highlightVulnerable({ projects, links }: Graph): HighlightedGraph {
  const vulnerableIds = projects.filter(({ severity }) => severity !== null).map(({ id }) => id)

  return {
    ...emphasize(
      links.filter(({ severity }) => severity !== null),
      vulnerableIds,
    ),
    count: vulnerableIds.length,
  }
}

function highlightShared({ services, links: allLinks }: Graph): HighlightedGraph {
  const links = allLinks.filter((link) => !isCommonLink(link))
  const sharedIds = services
    .map(({ id }) => id)
    .filter((id) => affectedProjectIds({ links }, id).length > 1)

  return {
    ...emphasize(
      links.filter(({ serviceId }) => sharedIds.includes(serviceId)),
      [],
    ),
    count: sharedIds.length,
  }
}

function highlightEnvironment(
  { links: allLinks }: Graph,
  environment: ServiceEnvironment,
): HighlightedGraph {
  const links = allLinks.filter(
    ({ environments }) => environments.includes(environment) || environments.includes('all'),
  )

  return { ...emphasize(links, []), count: new Set(links.map(({ serviceId }) => serviceId)).size }
}

export function highlightGraph(graph: Graph, highlight: Highlight): HighlightedGraph {
  switch (highlight) {
    case 'toDo':
      return highlightToDo(graph)
    case 'toCheck':
      return highlightToCheck(graph)
    case 'vulnerable':
      return highlightVulnerable(graph)
    case 'shared':
      return highlightShared(graph)
    case 'production':
    case 'preview':
      return highlightEnvironment(graph, highlight)
  }
}
