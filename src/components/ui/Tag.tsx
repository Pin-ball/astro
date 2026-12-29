import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

type TagProps = {
  readonly tone?: 'neutral' | 'warning'
  readonly children: ReactNode
}

export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex h-4.75 min-w-5 shrink-0 items-center justify-center rounded-[5px] px-1.5 text-xs font-medium whitespace-nowrap tabular-nums',
        tone === 'warning' ? 'bg-warning/15 text-warning' : 'bg-accent',
      )}
    >
      {children}
    </span>
  )
}
