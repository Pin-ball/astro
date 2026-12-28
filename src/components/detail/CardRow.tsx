import { cn } from '@src/lib/cn'
import Link from 'next/link'
import type { ReactNode } from 'react'

type CardRowProps = {
  readonly href?: string
  readonly children: ReactNode
}

export function CardRow({ href, children }: CardRowProps) {
  const className = 'flex min-h-13.5 items-center gap-3.5 px-4 py-2.5'

  if (href === undefined) return <li className={className}>{children}</li>

  return (
    <li>
      <Link href={href} className={cn(className, 'hover:bg-hover -outline-offset-2')}>
        {children}
      </Link>
    </li>
  )
}
