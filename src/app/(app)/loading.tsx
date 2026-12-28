import { SplitViewSkeleton } from '@src/components/layout/SplitViewSkeleton'
import { getTranslations } from 'next-intl/server'

export default async function Loading() {
  const t = await getTranslations('Actions')
  return <SplitViewSkeleton label={t('loading')} />
}
