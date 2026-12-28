import type { Usage } from '@src/domain/usage'
import { useTranslations } from 'next-intl'
import { UsageIcon } from '../icons/UsageIcon'
import type { SelectOption } from '../ui/SelectOptions'

export function useUsageOptions(usages: readonly Usage[]): SelectOption[] {
  const t = useTranslations('Usages')

  return usages.map((usage) => ({
    value: usage,
    label: t(usage),
    icon: <UsageIcon usage={usage} />,
  }))
}
