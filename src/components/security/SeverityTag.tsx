import { Tag } from '@src/components/ui/Tag'
import type { Level } from '@src/domain/attention'
import { useTranslations } from 'next-intl'
import { toneOfLevel } from './toneOfLevel'

export function SeverityTag({ severity }: { severity: Level }) {
  const t = useTranslations('Severities')

  return <Tag tone={toneOfLevel(severity)}>{t(severity)}</Tag>
}
