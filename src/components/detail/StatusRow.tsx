import { Tile } from '@src/components/ui/Tile'
import type { ReactNode } from 'react'
import { CardRow } from './CardRow'

type StatusRowProps = {
  readonly icon: ReactNode
  readonly color?: string
  readonly children: ReactNode
}

export function StatusRow({ icon, color, children }: StatusRowProps) {
  return (
    <CardRow>
      <Tile color={color}>{icon}</Tile>
      <span className="text-muted-foreground min-w-0 flex-1">{children}</span>
    </CardRow>
  )
}
