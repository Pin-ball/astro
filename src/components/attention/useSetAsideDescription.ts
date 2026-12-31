import type { SetAside } from '@src/domain/setAside'
import { useFormatter, useTranslations } from 'next-intl'

export function useSetAsideDescription(): (setAside: SetAside) => string {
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
