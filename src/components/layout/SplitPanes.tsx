import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

type SplitPanesProps = {
  readonly listLabel?: string
  readonly list: ReactNode
  readonly detail: ReactNode
  readonly hasSelection: boolean
}

export function SplitPanes({ listLabel, list, detail, hasSelection }: SplitPanesProps) {
  return (
    <div className="tablet:grid tablet:grid-cols-[clamp(400px,31%,440px)_minmax(0,1fr)] h-full min-h-0">
      <section
        aria-label={listLabel}
        className={cn(
          'tablet:border-r relative flex h-full min-h-0 min-w-0 flex-col pt-3',
          hasSelection && 'max-tablet:hidden',
        )}
      >
        {list}
      </section>
      <div className={cn('h-full min-h-0 min-w-0', !hasSelection && 'max-tablet:hidden')}>
        {detail}
      </div>
    </div>
  )
}
