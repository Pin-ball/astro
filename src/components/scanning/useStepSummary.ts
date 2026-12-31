import type { ScanStep } from '@src/domain/scan'
import { useFormatter, useTranslations } from 'next-intl'

export function useStepSummary(): (step: ScanStep) => string {
  const t = useTranslations('Scans')
  const format = useFormatter()

  return (step) => {
    if (step.state === 'pending' || step.state === 'running') return t(`states.${step.state}`)
    if (step.state === 'failed') return t(`failures.${step.failure ?? 'unexpected'}`)

    const changes = [
      step.resolvedActions > 0 && t('step.resolvedActions', { count: step.resolvedActions }),
      step.newServices > 0 && t('step.newServices', { count: step.newServices }),
      step.missingServices > 0 && t('step.missingServices', { count: step.missingServices }),
      step.hasNewCode && t('step.newCode'),
      step.hasNewVersion && t('step.newVersion'),
      step.isPartial && t('step.partial'),
    ].filter((change) => change !== false)

    const [firstChange, ...otherChanges] = changes
    if (firstChange === undefined) return t('step.unchanged')

    return format.list([firstChange, ...otherChanges.map((change) => change.toLocaleLowerCase())])
  }
}
