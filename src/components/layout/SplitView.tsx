'use client'

import { useSelectedLayoutSegment } from 'next/navigation'
import type { ReactNode } from 'react'
import { SplitPanes } from './SplitPanes'

type SplitViewProps = {
  readonly title: string
  readonly list: ReactNode
  readonly children: ReactNode
}

export function SplitView({ title, list, children }: SplitViewProps) {
  const hasSelection = useSelectedLayoutSegment() !== null

  return (
    <SplitPanes
      listLabel={title}
      hasSelection={hasSelection}
      list={
        <>
          <h1 className="tablet:sr-only px-5 pt-1 pb-2.5 text-lg font-semibold tracking-tight">
            {title}
          </h1>
          {list}
        </>
      }
      detail={children}
    />
  )
}
