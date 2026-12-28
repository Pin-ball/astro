import { Skeleton } from '../ui/Skeleton'
import { SplitPanes } from './SplitPanes'

const ROW_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8']

export function SplitViewSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="h-full min-h-0">
      <SplitPanes
        hasSelection={false}
        list={
          <div className="flex flex-col gap-2.5 px-3">
            <Skeleton className="h-9 shrink-0" />
            {ROW_KEYS.map((key) => (
              <Skeleton key={key} className="h-13.5 shrink-0" />
            ))}
          </div>
        }
        detail={
          <div className="flex flex-col gap-4 px-8 pt-7">
            <Skeleton className="h-12 w-45" />
            <Skeleton className="h-47" />
            <Skeleton className="h-47" />
          </div>
        }
      />
    </div>
  )
}
