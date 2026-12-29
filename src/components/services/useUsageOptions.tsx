import { UsageIcon } from '@src/components/icons/UsageIcon'
import type { SelectOption } from '@src/components/ui/SelectOptions'
import type { Usage } from '@src/domain/usage'
import { useTranslations } from 'next-intl'

export function useUsageOptions(usages: readonly Usage[]): SelectOption[] {
  const t = useTranslations('Usages')

  return usages.map((usage) => ({
    value: usage,
    label: t(usage),
    icon: <UsageIcon usage={usage} />,
  }))
}
