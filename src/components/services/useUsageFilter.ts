import type { ListFilter } from '@src/components/list/selectItems'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import { useTranslations } from 'next-intl'

type UsedItem = { readonly usages: readonly Usage[] }

export function useUsageFilter<Item extends UsedItem>(items: readonly Item[]): ListFilter<Item> {
  const t = useTranslations()
  const presentUsages = USAGES.filter((usage) => items.some(({ usages }) => usages.includes(usage)))

  return {
    key: 'usage',
    label: t('Links.usage'),
    options: presentUsages.map((usage) => ({ value: usage, label: t(`Usages.${usage}`) })),
    matches: ({ usages }, value) => usages.some((usage) => usage === value),
  }
}
