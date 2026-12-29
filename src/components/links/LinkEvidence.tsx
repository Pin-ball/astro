import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { EvidenceSource } from './EvidenceSource'

type LinkEvidenceProps = {
  readonly link: Pick<ProjectLink, 'isManual' | 'isMissing' | 'evidence'>
}

export function LinkEvidence({ link }: LinkEvidenceProps) {
  const t = useTranslations('Links')

  return (
    <>
      {link.isManual && <span className="mr-3">{t('manual')}</span>}
      {link.isMissing && <span className="mr-3">{t('lastEvidence')}</span>}
      {link.evidence.map((item) => (
        <EvidenceSource key={item.id} evidence={item} />
      ))}
    </>
  )
}
