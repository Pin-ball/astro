import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { DetailSkeleton } from './DetailSkeleton'
import { useSplitNavigation } from './SplitNavigation'
import { SplitPanes } from './SplitPanes'

type PendingPanesProps = {
  readonly listLabel: string
  readonly list: ReactNode
  readonly detail: ReactNode
}

export function PendingPanes({ listLabel, list, detail }: PendingPanesProps) {
  const t = useTranslations('Actions')
  const segment = useSelectedLayoutSegment()
  const { pendingHref } = useSplitNavigation()

  return (
    <SplitPanes
      listLabel={listLabel}
      hasSelection={segment !== null || pendingHref !== null}
      list={list}
      detail={
        <div className="relative h-full min-h-0">
          <div inert={pendingHref !== null} className="h-full min-h-0">
            {detail}
          </div>
          {pendingHref !== null && (
            <div
              key={pendingHref}
              role="status"
              aria-label={t('loading')}
              className="bg-background animate-in fade-in fill-mode-backwards max-tablet:animate-none absolute inset-0 z-10 delay-150 duration-150"
            >
              <DetailSkeleton />
            </div>
          )}
        </div>
      }
    />
  )
}
