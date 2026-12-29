'use client'

import { SplitNavigationProvider } from '@src/components/layout/SplitNavigation'
import type { Graph } from '@src/domain/graph/buildGraph'
import { ReactFlowProvider } from '@xyflow/react'
import type { ReactNode } from 'react'
import { MapPanes } from './MapPanes'

type MapViewProps = {
  readonly graph: Graph
  readonly children: ReactNode
}

export function MapView({ graph, children }: MapViewProps) {
  return (
    <SplitNavigationProvider>
      <ReactFlowProvider>
        <MapPanes graph={graph}>{children}</MapPanes>
      </ReactFlowProvider>
    </SplitNavigationProvider>
  )
}
