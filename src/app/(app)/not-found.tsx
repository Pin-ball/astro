import { Button } from '@src/components/ui/Button'
import { EmptyState } from '@src/components/ui/EmptyState'
import { PATHS } from '@src/paths'
import { getTranslations } from 'next-intl/server'

export default async function AppNotFound() {
  const t = await getTranslations('NotFound')

  return <EmptyState title={t('title')} action={<Button href={PATHS.home}>{t('home')}</Button>} />
}
