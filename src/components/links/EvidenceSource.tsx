import type { Evidence } from '@src/domain/project'
import { useTranslations } from 'next-intl'

type EvidenceSourceProps = {
  readonly evidence: Pick<Evidence, 'kind' | 'signal' | 'file' | 'line' | 'url'>
}

export function EvidenceSource({ evidence }: EvidenceSourceProps) {
  const t = useTranslations('Links')
  const { kind, signal, file, line, url } = evidence

  function describeSource(): string {
    switch (kind) {
      case 'deployment':
      case 'repository':
        return t(`evidence.${kind}`)
      case 'package':
      case 'variable':
      case 'file':
        return line === null ? (file ?? '') : `${file}:${line}`
    }
  }

  return (
    <span className="mr-3 inline-flex max-w-full flex-wrap gap-x-2 font-mono">
      <code className="wrap-anywhere">{signal}</code>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="decoration-ring hover:text-foreground wrap-anywhere underline underline-offset-3"
      >
        {describeSource()}
      </a>
    </span>
  )
}
