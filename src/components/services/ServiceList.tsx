'use client'

import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { AddItemLink } from '@src/components/list/AddItemLink'
import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { compareNames } from '@src/domain/compareNames'
import type { ServiceSummary } from '@src/domain/service'
import { compareServices } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import { useUsageFilter } from './useUsageFilter'
import { useUsageSummary } from './useUsageSummary'

type ServiceItem = ListItem & {
  readonly usages: readonly Usage[]
}

export function ServiceList({ services }: { services: readonly ServiceSummary[] }) {
  const t = useTranslations()
  const summarizeUsages = useUsageSummary()

  const items = services.map((service): ServiceItem => {
    const usageSummary = summarizeUsages(service.usages)

    return {
      id: service.id,
      name: service.name,
      subtitle: usageSummary,
      searchText: `${service.name} ${usageSummary}`,
      tile: <ServiceIcon service={service} />,
      usages: service.usages,
    }
  })

  const usageFilter = useUsageFilter(items)

  return (
    <ItemList
      name="services"
      action={<AddItemLink href={PATHS.services.new} label={t('Services.add')} />}
      items={items}
      filters={[usageFilter]}
      sorts={[
        {
          key: 'name',
          label: t('List.sortByName'),
          compare: compareNames,
        },
        {
          key: 'usage',
          label: t('Links.usage'),
          compare: compareServices,
          groupOf: ({ usages: [usage = 'other'] }) => t(`Usages.${usage}`),
        },
      ]}
    />
  )
}
