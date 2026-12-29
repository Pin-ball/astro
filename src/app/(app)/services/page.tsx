import { loadServices } from '@src/app/loaders'
import { ServiceDetail } from '@src/components/services/ServiceDetail'
import { Button } from '@src/components/ui/Button'
import { EmptyState } from '@src/components/ui/EmptyState'
import { compareNames } from '@src/domain/compareNames'
import { listUsedServices } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { getTranslations } from 'next-intl/server'

export default async function ServicesPage() {
  const services = await loadServices()
  const [firstService] = listUsedServices(services).toSorted(compareNames)
  if (firstService) return <ServiceDetail key={firstService.id} service={firstService} />

  const t = await getTranslations('Services')

  return (
    <EmptyState
      title={t('emptyTitle')}
      description={t('emptyDescription')}
      action={
        <Button href={PATHS.services.new} variant="primary">
          {t('add')}
        </Button>
      }
    />
  )
}
