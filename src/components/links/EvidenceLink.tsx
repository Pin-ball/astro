import type { Evidence } from '@src/domain/project'
import { useTranslations } from 'next-intl'

type EvidenceLinkProps = {
  readonly evidence: Pick<Evidence, 'signal' | 'file' | 'line' | 'url'>
}

export function EvidenceLink({ evidence: { signal, file, line, url } }: EvidenceLinkProps) {
  const t = useTranslations('Links')

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="decoration-ring underline-offset-3 hover:underline"
    >
      {signal === file ? (
        t('openFile')
      ) : (
        <code className="text-[12.5px] wrap-anywhere">{signal}</code>
      )}
      {line !== null && (
        <span className="text-muted-foreground ml-1.5 font-mono text-[11.5px]">{line}</span>
      )}
    </a>
  )
}
