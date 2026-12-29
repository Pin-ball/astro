import { DetailSkeleton } from '@src/components/layout/DetailSkeleton'
import { getTranslations } from 'next-intl/server'

export default async function Loading() {
  const t = await getTranslations('Actions')

  return (
    <div role="status" aria-label={t('loading')} className="mx-auto max-w-180 pt-7">
      <DetailSkeleton />
    </div>
  )
}
