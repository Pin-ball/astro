import { Skeleton } from '@src/components/ui/Skeleton'
import { useTranslations } from 'next-intl'

export function MapSkeleton() {
  const t = useTranslations('Actions')

  return (
    <div role="status" aria-label={t('loading')} className="flex h-full flex-col gap-4 p-5">
      <Skeleton className="h-10 w-60 shrink-0" />
      <Skeleton className="flex-1" />
    </div>
  )
}
