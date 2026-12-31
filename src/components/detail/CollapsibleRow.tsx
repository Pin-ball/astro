import { Collapsible } from '@base-ui/react/collapsible'
import { cn } from '@src/lib/cn'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'

type CollapsibleRowProps = {
  readonly summary: ReactNode
  readonly isNested?: boolean
  readonly isOpenByDefault?: boolean
  readonly children: ReactNode
}

export function CollapsibleRow({
  summary,
  isNested = false,
  isOpenByDefault = false,
  children,
}: CollapsibleRowProps) {
  const [isOpen, setIsOpen] = useState(isOpenByDefault)

  return (
    <li className={cn(isOpen && !isNested && 'bg-hover/50')}>
      <Collapsible.Root open={isOpen} onOpenChange={setIsOpen}>
        <Collapsible.Trigger
          className={cn(
            'group flex w-full px-4 text-left -outline-offset-2',
            isNested
              ? 'items-start gap-2.5 py-2 pl-15.5 text-[13px] max-sm:pl-4'
              : 'min-h-14.5 items-center gap-3.5 py-2.5',
            !isOpen && 'hover:bg-hover',
          )}
        >
          {summary}
          <ChevronDown
            className={cn(
              'text-muted-foreground size-4 shrink-0 transition-transform',
              isNested && 'mt-0.5',
              isOpen && 'rotate-180',
            )}
          />
        </Collapsible.Trigger>
        <Collapsible.Panel className={cn(isNested && 'pr-4 pb-3 pl-20 max-sm:pl-8.5')}>
          {children}
        </Collapsible.Panel>
      </Collapsible.Root>
    </li>
  )
}
