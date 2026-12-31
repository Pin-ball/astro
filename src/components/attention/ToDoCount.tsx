import { toneOfLevel } from '@src/components/security/toneOfLevel'
import { Tag } from '@src/components/ui/Tag'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { ActionSummary } from '@src/domain/actionSummary'
import { useTranslations } from 'next-intl'

export function ToDoCount({ level, count }: ActionSummary) {
  const t = useTranslations()
  const label = t('ToDo.summary', { level: t(`Severities.${level}`), count })

  return (
    <TextTooltip label={label}>
      <span className="flex">
        <Tag tone={toneOfLevel(level)}>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{label}</span>
        </Tag>
      </span>
    </TextTooltip>
  )
}
