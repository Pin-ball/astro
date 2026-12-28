'use client'

import { compareNames } from '@src/domain/compareNames'
import type { Service } from '@src/domain/service'
import { compareServices, countDependentProjects } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import { useTranslations } from 'next-intl'
import { ServiceIcon } from '../icons/ServiceIcon'
import type { ListItem } from '../list/ItemList'
import { ItemList } from '../list/ItemList'
import { useUsageSummary } from './useUsageSummary'

type ServiceItem = ListItem & {
  readonly usages: readonly Usage[]
  readonly projectCount: number
}

export function ServiceList({ services }: { services: readonly Service[] }) {
  const t = useTranslations()
  const summarizeUsages = useUsageSummary()

  const items = services.map((service): ServiceItem => {
    const projectCount = countDependentProjects(service.links)
    const usageSummary = summarizeUsages(service.usages).toLocaleLowerCase()

    return {
      id: service.id,
      name: service.name,
      subtitle: t('Services.subtitle', { count: projectCount, usages: usageSummary }),
      searchText: `${service.name} ${usageSummary}`,
      tile: <ServiceIcon service={service} />,
      usages: service.usages,
      projectCount,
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
