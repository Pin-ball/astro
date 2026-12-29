import { useAge } from '@src/components/ui/useAge'
import type { ProductionState } from '@src/domain/deployment'
import { useTranslations } from 'next-intl'

export function useProductionLabel(): (production: ProductionState) => string {
  const t = useTranslations('Versions')
  const ageOf = useAge('long')

  return (production) => {
    switch (production.kind) {
      case 'online':
        return production.unreleasedCount > 0
          ? t('unreleasedCount', { count: production.unreleasedCount })
          : t('onlineSince', { age: ageOf(production.since) })
      case 'failed':
        return t('failedSince', { age: ageOf(production.since) })
      case 'deploying':
        return t('deploying')
      case 'unknown':
        return t('unknown')
    }
  }
}
