import { SplitLink } from '@src/components/layout/SplitLink'
import { useSplitNavigation } from '@src/components/layout/SplitNavigation'
import { Tag } from '@src/components/ui/Tag'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

type ListRowProps = {
  readonly href: string
  readonly tile: ReactNode
  readonly title: string
  readonly subtitle: string
  readonly mark?: ReactNode
  readonly badge?: string | undefined
  readonly isCurrent: boolean
  readonly isShownByDefault: boolean
}

export function ListRow({
  href,
  tile,
  title,
  subtitle,
  mark,
  badge,
  isCurrent,
  isShownByDefault,
}: ListRowProps) {
  const row = useRef<HTMLAnchorElement>(null)
  const { pendingHref } = useSplitNavigation()
  const isSelected = pendingHref === null ? isCurrent : pendingHref === href

  useEffect(() => {
    if (isSelected) row.current?.scrollIntoView({ block: 'nearest' })
  }, [isSelected])

  return (
    <SplitLink
      ref={row}
      href={href}
      prefetch={false}
      data-row=""
      data-default={(isShownByDefault && pendingHref === null) || undefined}
      aria-current={isSelected ? 'true' : undefined}
      className="hover:bg-hover aria-[current=true]:bg-accent tablet:data-default:bg-accent flex min-h-13.5 scroll-mt-11 scroll-mb-6 items-start gap-3 rounded-[10px] px-3 py-2 -outline-offset-2"
    >
      <span className="flex h-9.5 items-center">{tile}</span>
      <span className="flex min-h-9.5 min-w-0 flex-1 flex-col justify-center">
        <span className="block font-medium wrap-anywhere">{title}</span>
        <span className="text-muted-foreground block truncate text-[12.5px]">{subtitle}</span>
      </span>
      {(mark || badge) && (
        <span className="flex h-9.5 items-center gap-1.5">
          {mark}
          {badge && <Tag>{badge}</Tag>}
        </span>
      )}
    </SplitLink>
  )
}
