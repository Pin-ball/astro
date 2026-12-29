import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import { loadDatabaseStatus, loadServices } from '@src/app/loaders'
import { TITLE_TEMPLATE } from '@src/app/titleTemplate'
import { SplitView } from '@src/components/layout/SplitView'
import { ServiceList } from '@src/components/services/ServiceList'
import { listUsedServices, summarizeService } from '@src/domain/service'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Services')
  return { title: { default: t('title'), template: TITLE_TEMPLATE } }
}

export default async function ServicesLayout({ children }: LayoutProps<'/services'>) {
  await requireOwner()

  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, services] = await Promise.all([getTranslations('Services'), loadServices()])

  return (
    <SplitView
      title={t('title')}
      list={<ServiceList services={listUsedServices(services).map(summarizeService)} />}
    >
      {children}
    </SplitView>
  )
}
