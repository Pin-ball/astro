import { Tag } from '@src/components/ui/Tag'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

type ListRowProps = {
  readonly href: string
  readonly tile: ReactNode
  readonly title: string
  readonly subtitle: string
  readonly badge?: string | undefined
  readonly isCurrent: boolean
  readonly isShownByDefault: boolean
}

export function ListRow({
  href,
  tile,
  title,
  subtitle,
  badge,
  isCurrent,
  isShownByDefault,
}: ListRowProps) {
  const row = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (isCurrent) row.current?.scrollIntoView({ block: 'nearest' })
  }, [isCurrent])

  return (
    <Link
      ref={row}
      href={href}
      prefetch={false}
      data-row=""
      data-default={isShownByDefault || undefined}
      aria-current={isCurrent ? 'true' : undefined}
      className="hover:bg-hover aria-[current=true]:bg-accent tablet:data-default:bg-accent flex min-h-13.5 scroll-mt-11 scroll-mb-6 items-center gap-3 rounded-[10px] px-3 py-2 -outline-offset-2"
    >
      {tile}
      <span className="min-w-0 flex-1">
        <span className="block font-medium wrap-anywhere">{title}</span>
        <span className="text-muted-foreground block truncate text-[12.5px]">{subtitle}</span>
      </span>
      {badge && <Tag>{badge}</Tag>}
    </Link>
  )
}
