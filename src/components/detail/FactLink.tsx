import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

type FactLinkProps = {
  readonly href: string | null
  readonly icon: ReactNode
  readonly children: string
}

export function FactLink({ href, icon, children }: FactLinkProps) {
  const content = (
    <>
      {icon}
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </>
  )
  const className = 'inline-flex min-w-0 items-center gap-1.75 [&_svg]:size-3.75 [&_svg]:shrink-0'

  if (href === null) return <span className={className}>{content}</span>

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={cn(
        className,
        'hover:text-foreground decoration-ring -my-1.5 py-1.5 underline-offset-3 hover:underline',
      )}
    >
      {content}
    </a>
  )
}
