import { cn } from '@src/lib/cn'

export function Skeleton({ className }: { className: string }) {
  return <div className={cn('bg-card border-divider animate-pulse rounded-xl border', className)} />
}
