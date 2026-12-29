import type { Graph } from './buildGraph'

export function affectedProjectIds({ links }: Pick<Graph, 'links'>, serviceId: string): string[] {
  return links.filter((link) => link.serviceId === serviceId).map(({ projectId }) => projectId)
}

export function usedServiceIds({ links }: Pick<Graph, 'links'>, projectId: string): string[] {
  return links.filter((link) => link.projectId === projectId).map(({ serviceId }) => serviceId)
}
