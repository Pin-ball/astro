import type { Usage } from '@src/domain/usage'
import { useTranslations } from 'next-intl'

export function useUsageSummary(): (usages: readonly Usage[]) => string {
  const t = useTranslations('Usages')

  return (usages) =>
    usages.map((usage, index) => (index === 0 ? t(usage) : t(usage).toLocaleLowerCase())).join(', ')
}
