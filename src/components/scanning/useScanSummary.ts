import type { Rescan, Scan } from '@src/domain/scan'
import { summarizeScan } from '@src/domain/scan'
import { useFormatter, useTranslations } from 'next-intl'

export type RescanTarget = Pick<Rescan, 'repositoryIds' | 'platforms'> & {
  readonly names: readonly string[]
}

function useScanChanges(): (scan: Pick<Scan, 'steps' | 'news'>) => string[] {
  const t = useTranslations('Scans.summary')

  return ({ steps, news }) => {
    const {
      resolvedActions,
      newServices,
      missingServices,
      newCode,
      newVersions,
      partial,
      failed,
      failedPlatforms,
    } = summarizeScan({ steps })
    const { newActions, newFlaws } = news ?? { newActions: 0, newFlaws: 0 }

    return [
      newActions > 0 && t('newActions', { count: newActions }),
      newFlaws > 0 && t('newFlaws', { count: newFlaws }),
      resolvedActions > 0 && t('resolvedActions', { count: resolvedActions }),
      newServices > 0 && t('newServices', { count: newServices }),
      missingServices > 0 && t('missingServices', { count: missingServices }),
      newCode > 0 && t('newCode', { count: newCode }),
      newVersions > 0 && t('newVersions', { count: newVersions }),
      partial > 0 && t('partial', { count: partial }),
      failed > 0 && t('failed', { count: failed }),
      failedPlatforms > 0 && t('failedPlatforms', { count: failedPlatforms }),
    ].filter((change) => change !== false)
  }
}

export function useScanSummary(): (scan: Scan) => string {
  const t = useTranslations('Scans.summary')
  const format = useFormatter()
  const listChanges = useScanChanges()

  return (scan) => {
    const changes = listChanges(scan)

    if (scan.isFirst) {
      const readRepositories = t('read', { count: summarizeScan(scan).read })

      return changes.length === 0
        ? readRepositories
        : t('first', { read: readRepositories, changes: format.list(changes) })
    }

    return changes.length === 0 ? t('unchanged') : t('changed', { changes: format.list(changes) })
  }
}

export function useRescanSummary(): (scan: Scan, target: RescanTarget) => string {
  const t = useTranslations('Scans.summary')
  const format = useFormatter()
  const listChanges = useScanChanges()

  return ({ steps }, { repositoryIds, platforms, names }) => {
    const changes = listChanges({
      steps: steps.filter(
        ({ repositoryId, platform }) =>
          repositoryIds.includes(repositoryId ?? '') || platforms.includes(platform ?? ''),
      ),
      news: null,
    })
    const projects = format.list(names)

    return changes.length === 0
      ? t('rescanned', { projects })
      : t('rescannedWithChanges', { projects, changes: format.list(changes) })
  }
}
