import type { ProjectLink } from '@src/domain/project'
import { useTranslations } from 'next-intl'

type LinkEvidenceProps = {
  readonly link: Pick<ProjectLink, 'isManual' | 'evidence'>
}

export function LinkEvidence({ link }: LinkEvidenceProps) {
  const t = useTranslations('Links')

  if (link.isManual) return t('manual')

  return link.evidence.map((item) => (
    <span key={item.id} className="mr-3 inline-flex max-w-full flex-wrap gap-x-2 font-mono">
      <code className="wrap-anywhere">{item.signal}</code>
      <a
        href={item.url}
        target="_blank"
        rel="noreferrer"
        className="decoration-ring hover:text-foreground wrap-anywhere underline underline-offset-3"
      >
        {item.line === null ? item.file : `${item.file}:${item.line}`}
      </a>
    </span>
  ))
}
