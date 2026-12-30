import type { PackageAlert } from '@src/domain/security'
import { useTranslations } from 'next-intl'

export function useVersionLabel(): (alert: PackageAlert) => string {
  const t = useTranslations('Security')

  return ({ version, fixedVersion, isPartlyFixed }) =>
    fixedVersion
      ? t(isPartlyFixed ? 'partlyFixed' : 'versions', { version, fixedVersion })
      : t('unfixed', { version })
}
