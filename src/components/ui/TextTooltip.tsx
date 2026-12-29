import { Tooltip } from '@base-ui/react/tooltip'
import { cn } from '@src/lib/cn'
import type { ReactElement } from 'react'

type TextTooltipProps = {
  readonly label: string
  readonly detail?: string | undefined
  readonly side?: 'top' | 'right'
  readonly isHiddenOnDesktop?: boolean
  readonly children: ReactElement
}

export function TextTooltip({
  label,
  detail,
  side = 'top',
  isHiddenOnDesktop = false,
  children,
}: TextTooltipProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner
          side={side}
          sideOffset={8}
          className={cn('z-50', isHiddenOnDesktop && 'desktop:hidden')}
        >
          <Tooltip.Popup className="bg-popover shadow-popup max-w-75 rounded-lg border px-2.75 py-1.75 text-xs">
            <span className="block font-medium">{label}</span>
            {detail && <span className="text-muted-foreground block">{detail}</span>}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
