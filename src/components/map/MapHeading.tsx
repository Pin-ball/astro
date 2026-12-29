import type { Node, NodeProps } from '@xyflow/react'

export type MapHeadingNode = Node<{ readonly title: string }, 'heading'>

export function MapHeading({ data }: NodeProps<MapHeadingNode>) {
  return <h2 className="text-muted-foreground text-[12.5px] font-medium">{data.title}</h2>
}
