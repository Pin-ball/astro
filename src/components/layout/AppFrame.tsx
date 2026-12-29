'use client'

import { chooseSidebar } from '@src/actions/preferences'
import { useReportFailure } from '@src/components/forms/useReportFailure'
import { cn } from '@src/lib/cn'
import type { SidebarState } from '@src/preferences/sidebar'
import { useTranslations } from 'next-intl'
import type { CSSProperties, ReactNode } from 'react'
import { useState } from 'react'
import { SidebarOpenContext } from './useIsSidebarOpen'
import { CLOSED_WIDTH_PX, OPEN_WIDTH_PX, useSidebarDrag } from './useSidebarDrag'

type AppFrameProps = {
  readonly initialSidebar: SidebarState
  readonly sidebar: ReactNode
  readonly children: ReactNode
}

type FrameStyle = CSSProperties & {
  readonly '--closed-width': string
  readonly '--open-width': string
  readonly '--sidebar-width'?: string
}

export function AppFrame({ initialSidebar, sidebar, children }: AppFrameProps) {
  const t = useTranslations('Sidebar')
  const reportFailure = useReportFailure()
  const [state, setState] = useState(initialSidebar)
  const isOpen = state === 'open'

  function toggle(): void {
    const next = isOpen ? 'closed' : 'open'
    setState(next)
    chooseSidebar(next).catch(reportFailure)
  }

  const { width, handleProps } = useSidebarDrag(isOpen, toggle)
  const isDragging = width !== null
  const style: FrameStyle = {
    '--closed-width': `${CLOSED_WIDTH_PX}px`,
    '--open-width': `${OPEN_WIDTH_PX}px`,
    ...(isDragging && { '--sidebar-width': `${width}px` }),
  }

  return (
    <SidebarOpenContext value={isOpen}>
      <div
        data-sidebar={state}
        style={style}
        className={cn(
          'bg-sidebar tablet:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] max-tablet:grid-rows-[auto_minmax(0,1fr)] desktop:data-[sidebar=open]:[--sidebar-width:var(--open-width)] relative grid h-dvh grid-cols-[minmax(0,1fr)] [--sidebar-width:var(--closed-width)]',
          !isDragging && 'transition-[grid-template-columns] duration-200',
        )}
      >
        {sidebar}
        <main className="bg-background max-tablet:mx-1.5 max-tablet:mt-0 max-tablet:mb-1.5 m-2 ml-0 min-h-0 min-w-0 overflow-hidden rounded-[14px] border">
          {children}
        </main>
        <button
          type="button"
          aria-label={t('toggle')}
          aria-expanded={isOpen}
          className={cn(
            'max-desktop:hidden after:bg-ring absolute inset-y-2 left-(--sidebar-width) w-3 -translate-x-1/2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:rounded-full after:mask-y-from-60% after:mask-y-to-100% after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100',
            isDragging ? 'after:opacity-100' : 'transition-[left] duration-200',
          )}
          {...handleProps}
        />
      </div>
    </SidebarOpenContext>
  )
}
