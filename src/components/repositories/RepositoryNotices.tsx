import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { useTranslations } from 'next-intl'
import { MissingToken } from './MissingToken'
import { PlatformNotice } from './PlatformNotice'

export function RepositoryNotices({ rows, failures, hasToken }: RepositoryOffer) {
  const t = useTranslations('Repositories')

  if (!hasToken) return <MissingToken />
  if (failures.length === 0 && rows.length === 0) {
    return <p className="text-muted-foreground mt-7">{t('empty')}</p>
  }

  return failures.map(({ platform, failure }) => (
    <PlatformNotice key={platform} platform={platform} failure={failure} />
  ))
}
