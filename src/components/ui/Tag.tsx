import type { Severity } from '@src/domain/vulnerability'
import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

export type TagTone = 'neutral' | 'warning' | Severity

type TagProps = {
  readonly tone?: TagTone
  readonly children: ReactNode
}

const TONE_CLASSES: Record<TagTone, string> = {
  neutral: 'bg-foreground/10',
  warning: 'bg-warning/15 text-warning',
  critical: 'bg-critical/15 text-critical',
  high: 'bg-high/15 text-high',
  moderate: 'bg-moderate/15 text-moderate',
  low: 'bg-low/15 text-low',
}

export function Tag({ tone = 'neutral', children }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex h-4.75 min-w-5 shrink-0 items-center justify-center rounded-[5px] px-1.5 text-xs font-medium whitespace-nowrap tabular-nums',
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  )
}
