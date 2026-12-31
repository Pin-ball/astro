import type { ActionDecision } from '@src/domain/actionDecision'
import { useFormatter, useTranslations } from 'next-intl'

export function useDecisionDescription(): (decision: ActionDecision) => string {
  const t = useTranslations('SetAside')
  const format = useFormatter()

  return ({ until, reason, handledAt }) => {
    if (handledAt) return t('toCheck')
    if (reason) return t('ignoredBecause', { reason: t(`reasons.${reason}`).toLowerCase() })

    return until
      ? t('until', { date: format.dateTime(until, { dateStyle: 'long', timeZone: 'UTC' }) })
      : ''
  }
}
