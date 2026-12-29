import { useSelectedLayoutSegment } from 'next/navigation'
import type { ReactNode } from 'react'
import { PendingDetail } from './PendingDetail'
import { useSplitNavigation } from './SplitNavigation'
import { SplitPanes } from './SplitPanes'

type PendingPanesProps = {
  readonly listLabel: string
  readonly list: ReactNode
  readonly detail: ReactNode
}

export function PendingPanes({ listLabel, list, detail }: PendingPanesProps) {
  const segment = useSelectedLayoutSegment()
  const { pendingHref } = useSplitNavigation()

  return (
    <SplitPanes
      listLabel={listLabel}
      hasSelection={segment !== null || pendingHref !== null}
      list={list}
      detail={<PendingDetail>{detail}</PendingDetail>}
    />
  )
}
