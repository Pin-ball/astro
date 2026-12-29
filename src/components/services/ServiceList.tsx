'use client'

import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import type { ListItem } from '@src/components/list/ItemList'
import { ItemList } from '@src/components/list/ItemList'
import { compareNames } from '@src/domain/compareNames'
import type { ServiceSummary } from '@src/domain/service'
import { compareServices } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import { useTranslations } from 'next-intl'
import { useUsageSummary } from './useUsageSummary'

type ServiceItem = ListItem & {
  readonly usages: readonly Usage[]
  readonly projectCount: number
}

export function ServiceList({ services }: { services: readonly ServiceSummary[] }) {
  const t = useTranslations()
  const summarizeUsages = useUsageSummary()

  const items = services.map((service): ServiceItem => {
    const usageSummary = summarizeUsages(service.usages).toLocaleLowerCase()

    return {
      id: service.id,
      name: service.name,
      subtitle: t('Services.subtitle', { count: service.projectCount, usages: usageSummary }),
      searchText: `${service.name} ${usageSummary}`,
      tile: <ServiceIcon service={service} />,
      usages: service.usages,
      projectCount: service.projectCount,
    }
  })

  const presentUsages = USAGES.filter((usage) => items.some((item) => item.usages.includes(usage)))

  return (
    <ItemList
      name="services"
      items={items}
      filters={[
        {
          key: 'usage',
          label: t('Links.usage'),
          options: presentUsages.map((usage) => ({
            value: usage,
            label: t(`Usages.${usage}`),
          })),
          matches: ({ usages }, value) => usages.some((usage) => usage === value),
        },
      ]}
      sorts={[
        {
          key: 'usage',
          label: t('Links.usage'),
          compare: compareServices,
          groupOf: ({ usages: [usage = 'other'] }) => t(`Usages.${usage}`),
        },
        {
          key: 'projects',
          label: t('Services.projectCount'),
          compare: (first, second) =>
            second.projectCount - first.projectCount || compareNames(first, second),
        },
        {
          key: 'name',
          label: t('List.sortByName'),
          compare: compareNames,
        },
      ]}
    />
  )
}
