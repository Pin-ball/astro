import { requireOwner } from '@src/access/requireOwner'
import { SplitView } from '@src/components/layout/SplitView'
import { ServiceList } from '@src/components/services/ServiceList'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { database } from '@src/db/server'
import { listUsedServices } from '@src/domain/service'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { TITLE_TEMPLATE } from '../../titleTemplate'
import { DatabaseUnavailable } from '../DatabaseUnavailable'
import { loadServices } from '../loaders'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Services')
  return { title: { default: t('title'), template: TITLE_TEMPLATE } }
}

export default async function ServicesLayout({ children }: LayoutProps<'/services'>) {
  await requireOwner()

  const status = await readDatabaseStatus(database)
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, services] = await Promise.all([getTranslations('Services'), loadServices()])

  return (
    <SplitView title={t('title')} list={<ServiceList services={listUsedServices(services)} />}>
      {children}
    </SplitView>
  )
}
