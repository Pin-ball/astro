import { Tag } from '@src/components/ui/Tag'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { Severity } from '@src/domain/vulnerability'
import { useTranslations } from 'next-intl'

type SeverityCountProps = {
  readonly severity: Severity
  readonly count: number
}

export function SeverityCount({ severity, count }: SeverityCountProps) {
  const t = useTranslations()
  const label = t('Security.inProduction', { severity: t(`Severities.${severity}`), count })

  return (
    <TextTooltip label={label}>
      <span className="flex">
        <Tag tone={severity}>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{label}</span>
        </Tag>
      </span>
    </TextTooltip>
  )
}
