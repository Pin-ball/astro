import { Tag } from '@src/components/ui/Tag'
import type { Level } from '@src/domain/attention'
import { useTranslations } from 'next-intl'

export function SeverityTag({ severity }: { severity: Level }) {
  const t = useTranslations('Severities')

  return <Tag tone={severity === 'info' ? 'neutral' : severity}>{t(severity)}</Tag>
}
