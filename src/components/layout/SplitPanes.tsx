'use client'

import { cn } from '@src/lib/cn'
import { LIST_WIDTH_LIMITS_PX } from '@src/preferences/listWidth'
import { useTranslations } from 'next-intl'
import type { CSSProperties, ReactNode } from 'react'
import { useRef } from 'react'
import { useListWidth } from './ListWidthProvider'
import { useListResize } from './useListResize'

const DEFAULT_WIDTH_PX = 400

type SplitPanesProps = {
  readonly listLabel?: string
  readonly list: ReactNode
  readonly detail: ReactNode
  readonly hasSelection: boolean
}

type PanesStyle = CSSProperties & {
  readonly '--list-width'?: string
}

export function SplitPanes({ listLabel, list, detail, hasSelection }: SplitPanesProps) {
  const t = useTranslations('Actions')
  const { width } = useListWidth()
  const listRef = useRef<HTMLElement>(null)
  const { isDragging, handleProps } = useListResize(listRef)
  const style: PanesStyle = width === null ? {} : { '--list-width': `${width}px` }

  return (
    <div
      style={style}
      className="tablet:grid tablet:grid-cols-[var(--default-list-width)_minmax(0,1fr)] desktop:grid-cols-[min(var(--list-width,var(--default-list-width)),100%-480px)_minmax(0,1fr)] h-full min-h-0 [--default-list-width:clamp(400px,31%,440px)]"
    >
      <section
        ref={listRef}
        aria-label={listLabel}
        className={cn(
          'tablet:border-r relative flex h-full min-h-0 min-w-0 flex-col pt-3',
          hasSelection && 'max-tablet:hidden',
        )}
      >
        {list}
        <hr
          tabIndex={0}
          aria-label={t('resizeList')}
          aria-orientation="vertical"
          aria-valuemin={LIST_WIDTH_LIMITS_PX.min}
          aria-valuemax={LIST_WIDTH_LIMITS_PX.max}
          aria-valuenow={width ?? DEFAULT_WIDTH_PX}
          className={cn(
            'max-desktop:hidden after:bg-ring absolute inset-y-0 left-full z-20 h-auto w-3 cursor-col-resize touch-none border-0 outline-none select-none after:absolute after:inset-y-0 after:left-0 after:w-0.5 after:-translate-x-1/2 after:rounded-full after:mask-y-from-60% after:mask-y-to-100% after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100',
            isDragging && 'after:opacity-100',
          )}
          {...handleProps}
        />
      </section>
      <div className={cn('h-full min-h-0 min-w-0', !hasSelection && 'max-tablet:hidden')}>
        {detail}
      </div>
    </div>
  )
}
