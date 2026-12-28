'use client'

import { Button } from '@src/components/ui/Button'
import { EmptyState } from '@src/components/ui/EmptyState'
import { useTranslations } from 'next-intl'

export default function AppError({ retry }: { retry: () => void }) {
  const t = useTranslations()

  return (
    <EmptyState
      title={t('ErrorPage.title')}
      action={<Button onClick={() => retry()}>{t('Actions.retry')}</Button>}
    />
  )
}
