'use client'

import type { ReactNode } from 'react'
import { PendingPanes } from './PendingPanes'
import { SplitNavigationProvider } from './SplitNavigation'

type SplitViewProps = {
  readonly title: string
  readonly list: ReactNode
  readonly children: ReactNode
}

export function SplitView({ title, list, children }: SplitViewProps) {
  return (
    <SplitNavigationProvider>
      <PendingPanes
        listLabel={title}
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
    </SplitNavigationProvider>
  )
}
