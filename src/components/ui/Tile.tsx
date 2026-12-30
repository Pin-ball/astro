import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

export type TileSize = 'small' | 'medium' | 'large'

type TileProps = {
  readonly size?: TileSize | undefined
  readonly color?: string | undefined
  readonly children: ReactNode
}

const SIZE_CLASSES: Record<TileSize, string> = {
  small: 'size-4 rounded-sm text-[10px] [&_svg]:size-4',
  medium: 'bg-foreground/10 size-8 rounded-[9px] text-sm [&_svg]:size-4.5',
  large: 'bg-foreground/10 size-12 rounded-[13px] text-xl [&_svg]:size-6.5',
}

export function Tile({ size = 'medium', color, children }: TileProps) {
  return (
    <span
      aria-hidden="true"
      style={{ color }}
      className={cn(
        'grid shrink-0 place-items-center leading-none font-semibold uppercase',
        SIZE_CLASSES[size],
        color && size !== 'small' && 'bg-current/15',
      )}
    >
      {children}
    </span>
  )
}
