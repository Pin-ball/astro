import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { SplitLink } from '@src/components/layout/SplitLink'
import type { TagTone } from '@src/components/ui/Tag'
import { cn } from '@src/lib/cn'
import type { Node, NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import type { ReactNode } from 'react'

export type MapCardNode = Node<
  {
    readonly href: string
    readonly icon: ReactNode
    readonly name: string
    readonly subtitle: string | null
    readonly isSelected: boolean
    readonly isDimmed: boolean
    readonly tone: TagTone
    readonly subtitleTone: TagTone
    readonly onPoint: () => void
    readonly onLeave: () => void
    readonly onKeyboardFocus: () => void
  },
  'card'
>

const BORDER_CLASSES: Record<TagTone, string> = {
  neutral: 'hover:border-ring',
  warning: 'border-warning',
  critical: 'border-critical ring-critical/25 ring-3',
  high: 'border-high',
  moderate: 'border-moderate',
  low: 'border-low',
}

const SUBTITLE_CLASSES: Record<TagTone, string> = {
  neutral: 'text-muted-foreground',
  warning: 'text-warning',
  critical: 'text-critical',
  high: 'text-high',
  moderate: 'text-moderate',
  low: 'text-low',
}

export function MapCard({ data }: NodeProps<MapCardNode>) {
  const { href, icon, name, subtitle, isSelected, isDimmed, tone, subtitleTone } = data
  const linkRef = useFocusOnClose<HTMLAnchorElement>(isSelected)

  return (
    <>
      <Handle type="target" position={Position.Left} isConnectable={false} className="opacity-0" />
      <SplitLink
        ref={linkRef}
        href={href}
        prefetch={false}
        draggable={false}
        aria-current={isSelected ? 'true' : undefined}
        className={cn(
          'nopan bg-card aria-[current=true]:border-foreground pointer-events-auto flex size-full items-center gap-3 rounded-[10px] border px-2.5 transition-opacity',
          BORDER_CLASSES[tone],
          isDimmed && 'opacity-25',
        )}
        onPointerEnter={data.onPoint}
        onPointerLeave={data.onLeave}
        onFocus={({ currentTarget }) => {
          if (currentTarget.matches(':focus-visible')) data.onKeyboardFocus()
        }}
        onBlur={data.onLeave}
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{name}</span>
          {subtitle && (
            <span className={cn('block truncate text-xs', SUBTITLE_CLASSES[subtitleTone])}>
              {subtitle}
            </span>
          )}
        </span>
      </SplitLink>
      <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-0" />
    </>
  )
}
