import type { ReactNode } from 'react'

type EvidenceRowProps = {
  readonly source: string | null
  readonly children: ReactNode
}

export function EvidenceRow({ source, children }: EvidenceRowProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3.5">
      <span className="text-muted-foreground wrap-anywhere">{source}</span>
      {children}
    </div>
  )
}
