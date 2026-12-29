import { ExternalLink } from '@src/components/ui/ExternalLink'
import type { Evidence } from '@src/domain/project'
import { useTranslations } from 'next-intl'

type EvidenceLinkProps = {
  readonly evidence: Pick<Evidence, 'signal' | 'file' | 'line' | 'url'>
}

export function EvidenceLink({ evidence: { signal, file, line, url } }: EvidenceLinkProps) {
  const t = useTranslations('Links')

  return (
    <ExternalLink href={url}>
      {signal === file ? (
        t('openFile')
      ) : (
        <code className="text-[12.5px] wrap-anywhere">{signal}</code>
      )}
      {line !== null && (
        <span className="text-muted-foreground ml-1.5 font-mono text-[11.5px]">{line}</span>
      )}
    </ExternalLink>
  )
}
