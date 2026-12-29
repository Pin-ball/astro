import type { GraphArrangement, GraphGroup, ProjectGroup } from '@src/domain/graph/arrangeGraph'
import type { GraphProject, GraphService } from '@src/domain/graph/buildGraph'
import type { Usage } from '@src/domain/usage'

export const CARD_WIDTH_PX = 240
export const CARD_HEIGHT_PX = 54
export const HEADING_HEIGHT_PX = 26
const CARD_GAP_PX = 8
const GROUP_GAP_PX = 18
const COLUMN_GAP_PX = 120

type Place = { readonly x: number; readonly y: number }

type GroupHeading = { readonly usage: Usage } | { readonly group: ProjectGroup }

type MapNode =
  | { readonly kind: 'heading'; readonly id: string; readonly heading: GroupHeading }
  | { readonly kind: 'project'; readonly id: string; readonly project: GraphProject }
  | { readonly kind: 'service'; readonly id: string; readonly service: GraphService }

type PlacedNode = MapNode & Place

type ColumnGroup = {
  readonly heading: MapNode
  readonly cards: readonly MapNode[]
}

function serviceGroups(groups: readonly GraphGroup<Usage, GraphService>[]): ColumnGroup[] {
  return groups.map(({ key, items }) => ({
    heading: { kind: 'heading', id: `usage-${key}`, heading: { usage: key } },
    cards: items.map((service) => ({ kind: 'service', id: service.id, service })),
  }))
}

function projectGroups(groups: readonly GraphGroup<ProjectGroup, GraphProject>[]): ColumnGroup[] {
  return groups.map(({ key, items }) => ({
    heading: { kind: 'heading', id: `group-${key}`, heading: { group: key } },
    cards: items.map((project) => ({ kind: 'project', id: project.id, project })),
  }))
}

function placeColumn(groups: readonly ColumnGroup[], x: number): PlacedNode[] {
  let y = 0

  return groups.flatMap(({ heading, cards }) => {
    const placedHeading = { ...heading, x, y }
    y += HEADING_HEIGHT_PX

    const placedCards = cards.map((card, index) => ({
      ...card,
      x,
      y: y + index * (CARD_HEIGHT_PX + CARD_GAP_PX),
    }))
    y += cards.length * (CARD_HEIGHT_PX + CARD_GAP_PX) - CARD_GAP_PX + GROUP_GAP_PX

    return [placedHeading, ...placedCards]
  })
}

function columnHeight(nodes: readonly PlacedNode[]): number {
  return Math.max(...nodes.map(({ y }) => y)) + CARD_HEIGHT_PX
}

export function placeNodes({ upstream, projects, downstream }: GraphArrangement): PlacedNode[] {
  const columns = [serviceGroups(upstream), projectGroups(projects), serviceGroups(downstream)]
    .filter((groups) => groups.length > 0)
    .map((groups, index) => placeColumn(groups, index * (CARD_WIDTH_PX + COLUMN_GAP_PX)))
  const tallest = Math.max(...columns.map(columnHeight))

  return columns.flatMap((nodes) => {
    const top = (tallest - columnHeight(nodes)) / 2

    return nodes.map((node) => ({ ...node, y: node.y + top }))
  })
}
