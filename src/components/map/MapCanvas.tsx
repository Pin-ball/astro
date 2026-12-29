import '@xyflow/react/base.css'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { useProductionLabel } from '@src/components/versions/useProductionLabel'
import { arrangeGraph } from '@src/domain/graph/arrangeGraph'
import type { Graph } from '@src/domain/graph/buildGraph'
import type { Emphasis, Highlight } from '@src/domain/graph/emphasis'
import { focusOn, highlightGraph } from '@src/domain/graph/emphasis'
import { cn } from '@src/lib/cn'
import { PATHS } from '@src/paths'
import type { Edge } from '@xyflow/react'
import { Background, ReactFlow, useReactFlow, useViewportStore } from '@xyflow/react'
import { useTranslations } from 'next-intl'
import { FitOnMount } from './FitOnMount'
import type { MapCardNode } from './MapCard'
import { MapCard } from './MapCard'
import { MapControls } from './MapControls'
import type { MapHeadingNode } from './MapHeading'
import { MapHeading } from './MapHeading'
import { CARD_HEIGHT_PX, CARD_WIDTH_PX, HEADING_HEIGHT_PX, placeNodes } from './placeNodes'

const NODE_TYPES = { card: MapCard, heading: MapHeading }
const FIT_OPTIONS = { padding: '24px', maxZoom: 1 } as const
const NO_NODE_DESCRIPTION = { 'node.a11yDescription.default': '' }

type MapCanvasProps = {
  readonly graph: Graph
  readonly selectedId: string | undefined
  readonly pointedId: string | undefined
  readonly highlight: Highlight | null
  readonly onPoint: (id: string) => void
  readonly onLeave: (id: string) => void
}

export function MapCanvas({
  graph,
  selectedId,
  pointedId,
  highlight,
  onPoint,
  onLeave,
}: MapCanvasProps) {
  const t = useTranslations()
  const labelOfProduction = useProductionLabel()
  const { fitView, getViewport, setCenter } = useReactFlow()
  const width = useViewportStore((viewport) => viewport.width)
  const height = useViewportStore((viewport) => viewport.height)

  const focusedId = pointedId ?? selectedId
  const placedNodes = placeNodes(arrangeGraph(graph))
  const placeKey = placedNodes.map(({ id }) => id).join()
  const columnXs = new Map(placedNodes.map(({ id, x }) => [id, x]))
  const isWarning = focusedId === undefined && highlight === 'toCheck'

  function findEmphasis(): Emphasis | null {
    if (focusedId !== undefined) return focusOn(graph, focusedId)

    return highlight === null ? null : highlightGraph(graph, highlight)
  }

  const emphasis = findEmphasis()

  function reveal(x: number, y: number): void {
    const viewport = getViewport()
    const left = x * viewport.zoom + viewport.x
    const top = y * viewport.zoom + viewport.y
    const right = left + CARD_WIDTH_PX * viewport.zoom
    const bottom = top + CARD_HEIGHT_PX * viewport.zoom
    if (left >= 0 && top >= 0 && right <= width && bottom <= height) return

    setCenter(x + CARD_WIDTH_PX / 2, y + CARD_HEIGHT_PX / 2, { zoom: viewport.zoom, duration: 200 })
  }

  const nodes = placedNodes.map((placed): MapCardNode | MapHeadingNode => {
    const { id, x, y } = placed
    const size = {
      width: CARD_WIDTH_PX,
      height: placed.kind === 'heading' ? HEADING_HEIGHT_PX : CARD_HEIGHT_PX,
    }
    const box = { id, position: { x, y }, ...size, measured: size }

    if (placed.kind === 'heading') {
      const { heading } = placed
      const title =
        'usage' in heading ? t(`Usages.${heading.usage}`) : t(`Map.groups.${heading.group}`)

      return { ...box, type: 'heading', data: { title } }
    }

    const isProject = placed.kind === 'project'
    const isSelected = id === selectedId
    const itemHref = isProject ? PATHS.map.project(id) : PATHS.map.service(id)

    return {
      ...box,
      type: 'card',
      data: {
        href: isSelected ? PATHS.map.overview : itemHref,
        icon: isProject ? (
          <ProjectIcon look={placed.project.look} />
        ) : (
          <ServiceIcon service={placed.service} />
        ),
        name: isProject ? placed.project.name : placed.service.name,
        subtitle: isProject
          ? placed.project.production && labelOfProduction(placed.project.production)
          : t('Map.projectCount', { count: placed.service.projectCount }),
        isSelected,
        isDimmed: emphasis !== null && !emphasis.ids.has(id),
        isWarning: isWarning && emphasis?.ids.has(id) === true,
        isFailing: isProject && placed.project.production?.kind === 'failed',
        onPoint: () => onPoint(id),
        onLeave: () => onLeave(id),
        onKeyboardFocus: () => {
          onPoint(id)
          reveal(x, y)
        },
      },
    }
  })

  const edges = graph.links.map((link): Edge => {
    const { projectId, serviceId } = link
    const isServiceFirst = (columnXs.get(serviceId) ?? 0) < (columnXs.get(projectId) ?? 0)
    const isEmphasized = emphasis?.links.has(link) ?? false

    return {
      id: `${projectId}-${serviceId}`,
      source: isServiceFirst ? serviceId : projectId,
      target: isServiceFirst ? projectId : serviceId,
      domAttributes: { 'aria-hidden': true },
      className: cn(
        'transition-opacity',
        isEmphasized && '[--xy-edge-stroke:var(--foreground)]',
        isEmphasized && isWarning && '[--xy-edge-stroke:var(--warning)]',
        emphasis !== null && !isEmphasized && 'opacity-15',
      ),
    }
  })

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={NODE_TYPES}
      fitView
      fitViewOptions={FIT_OPTIONS}
      minZoom={0.3}
      maxZoom={1.5}
      nodesDraggable={false}
      nodesConnectable={false}
      nodesFocusable={false}
      edgesFocusable={false}
      elementsSelectable={false}
      zoomOnDoubleClick={false}
      ariaLabelConfig={NO_NODE_DESCRIPTION}
      proOptions={{ hideAttribution: true }}
      className="[--xy-background-color:transparent] [--xy-edge-stroke-width:1.5] [--xy-edge-stroke:var(--ring)]"
    >
      <FitOnMount key={`${width}x${height} ${placeKey}`} options={FIT_OPTIONS} />
      <Background gap={20} color="var(--border)" />
      <MapControls onRecenter={() => fitView({ ...FIT_OPTIONS, duration: 200 })} />
    </ReactFlow>
  )
}
