import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

type DetailProps = {
  readonly title: string
  readonly parent: { readonly href: string; readonly label: string }
  readonly footer?: ReactNode
  readonly children: ReactNode
}

export function Detail({ title, parent, footer, children }: DetailProps) {
  return (
    <article aria-label={title} className="@container flex h-full min-h-0 flex-col">
      <div className="max-tablet:px-4 max-tablet:pt-5 min-h-0 flex-1 overflow-y-auto px-8 pt-7 pb-12">
        <Link
          href={parent.href}
          className="text-muted-foreground hover:text-foreground tablet:hidden mb-4 inline-flex items-center gap-1.75 text-[13px]"
        >
          <ArrowLeft className="size-4" />
          {parent.label}
        </Link>
        <div className="max-w-310">{children}</div>
      </div>
      {footer && (
        <footer className="max-tablet:px-4 flex gap-2 border-t px-8 py-3">{footer}</footer>
      )}
    </article>
  )
}
