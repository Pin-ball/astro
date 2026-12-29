import { useFocusOnClose } from '@src/components/forms/useFocusOnClose'
import { SplitLink } from '@src/components/layout/SplitLink'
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
    readonly isWarning: boolean
    readonly isFailing: boolean
    readonly onPoint: () => void
    readonly onLeave: () => void
    readonly onKeyboardFocus: () => void
  },
  'card'
>

export function MapCard({ data }: NodeProps<MapCardNode>) {
  const { href, icon, name, subtitle, isSelected, isDimmed, isWarning, isFailing } = data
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
          'nopan bg-card hover:border-ring aria-[current=true]:border-foreground pointer-events-auto flex size-full items-center gap-3 rounded-[10px] border px-2.5 transition-opacity',
          isWarning && 'border-warning',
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
            <span
              className={cn(
                'block truncate text-xs',
                isFailing ? 'text-warning' : 'text-muted-foreground',
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      </SplitLink>
      <Handle type="source" position={Position.Right} isConnectable={false} className="opacity-0" />
    </>
  )
}
