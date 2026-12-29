import type { Usage } from '@src/domain/usage'
import { useTranslations } from 'next-intl'

export function useUsageLabel(): (usage: Usage | null) => string {
  const t = useTranslations()

  return (usage) => (usage ? t(`Usages.${usage}`) : t('Links.unknownUsage'))
}
