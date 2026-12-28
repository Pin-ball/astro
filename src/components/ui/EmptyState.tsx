import type { ReactNode } from 'react'

type EmptyStateProps = {
  readonly title: string
  readonly description?: string
  readonly action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1.5 p-6 text-center">
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="text-muted-foreground max-w-100">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
