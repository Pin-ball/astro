import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

type LinkBranchProps = {
  readonly icon: ReactNode
  readonly label: string
  readonly isIncomplete?: boolean
  readonly children: ReactNode
}

export function LinkBranch({ icon, label, isIncomplete = false, children }: LinkBranchProps) {
  return (
    <li className="before:bg-border relative flex gap-4.5 py-1.25 before:absolute before:-top-1.5 before:bottom-0 before:left-3 before:w-px last:before:bottom-auto last:before:h-3">
      <span
        aria-hidden="true"
        className={cn(
          'bg-card text-foreground relative grid size-6 shrink-0 place-items-center rounded-full border [&_svg]:size-3.25',
          isIncomplete && 'border-ring',
        )}
      >
        {icon}
      </span>
      <span className="text-muted-foreground w-18 shrink-0 leading-6 @max-[600px]:-mr-2">
        {label}
      </span>
      <div className="min-w-0 flex-1 leading-6">{children}</div>
    </li>
  )
}
