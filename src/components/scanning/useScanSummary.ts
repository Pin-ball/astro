import type { Scan } from '@src/domain/scan'
import { summarizeScan } from '@src/domain/scan'
import { useFormatter, useTranslations } from 'next-intl'

export function useScanSummary(): (scan: Scan) => string {
  const t = useTranslations('Scans.summary')
  const format = useFormatter()

  return (scan) => {
    const { read, resolvedActions, newLinks, missingLinks, newCode, newVersions, partial, failed } =
      summarizeScan(scan)
    const { newActions, newFlaws } = scan.news ?? { newActions: 0, newFlaws: 0 }
    const changes = [
      newActions > 0 && t('newActions', { count: newActions }),
      newFlaws > 0 && t('newFlaws', { count: newFlaws }),
      resolvedActions > 0 && t('resolvedActions', { count: resolvedActions }),
      newLinks > 0 && t('newLinks', { count: newLinks }),
      missingLinks > 0 && t('missingLinks', { count: missingLinks }),
      newCode > 0 && t('newCode', { count: newCode }),
      newVersions > 0 && t('newVersions', { count: newVersions }),
      partial > 0 && t('partial', { count: partial }),
      failed > 0 && t('failed', { count: failed }),
    ].filter((change) => change !== false)

    if (scan.isFirst) {
      const readRepositories = t('read', { count: read })

      return changes.length === 0
        ? readRepositories
        : t('first', { read: readRepositories, changes: format.list(changes) })
    }

    return changes.length === 0 ? t('unchanged') : t('changed', { changes: format.list(changes) })
  }
}
