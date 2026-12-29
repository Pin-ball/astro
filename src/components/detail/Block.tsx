import type { ReactNode } from 'react'

type BlockProps = {
  readonly title: string
  readonly count?: number
  readonly hint?: ReactNode
  readonly action?: ReactNode
  readonly children: ReactNode
}

export function Block({ title, count, hint, action, children }: BlockProps) {
  return (
    <section className="mt-8">
      <div className="mb-2 flex min-h-8 items-center gap-2">
        <h2 className="font-semibold">{title}</h2>
        {count !== undefined && <span className="text-muted-foreground text-[13px]">{count}</span>}
        {hint}
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  )
}
