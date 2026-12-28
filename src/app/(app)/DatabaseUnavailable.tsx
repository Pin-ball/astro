import { RefreshButton } from '@src/components/layout/RefreshButton'
import { EmptyState } from '@src/components/ui/EmptyState'
import type { DatabaseStatus } from '@src/db/readDatabaseStatus'
import { getTranslations } from 'next-intl/server'

type DatabaseUnavailableProps = {
  readonly status: Exclude<DatabaseStatus, { state: 'ready' }>
}

export async function DatabaseUnavailable({ status }: DatabaseUnavailableProps) {
  const t = await getTranslations()

  return (
    <EmptyState
      title={t('Database.unavailable')}
      description={
        status.state === 'unconfigured'
          ? t('Database.unconfigured')
          : t('Database.failed', { code: status.code })
      }
      action={<RefreshButton label={t('Actions.retry')} />}
    />
  )
}
