import { Skeleton } from '@src/components/ui/Skeleton'

export function DetailSkeleton() {
  return (
    <div className="max-tablet:px-4 flex flex-col gap-4 px-8 pt-7">
      <Skeleton className="h-12 w-45" />
      <Skeleton className="h-47" />
      <Skeleton className="h-47" />
    </div>
  )
}
