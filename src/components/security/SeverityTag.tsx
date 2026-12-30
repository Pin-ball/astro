import { Tag } from '@src/components/ui/Tag'
import type { Severity } from '@src/domain/vulnerability'
import { useTranslations } from 'next-intl'

export function SeverityTag({ severity }: { severity: Severity }) {
  const t = useTranslations('Severities')

  return <Tag tone={severity}>{t(severity)}</Tag>
}
