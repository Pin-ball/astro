import { TextTooltip } from '@src/components/ui/TextTooltip'
import type { Severity } from '@src/domain/vulnerability'
import { cn } from '@src/lib/cn'
import { useTranslations } from 'next-intl'

const DOT_CLASSES: Record<Severity, string> = {
  critical: 'bg-critical',
  high: 'bg-high',
  moderate: 'bg-moderate',
  low: 'bg-low',
}

export function SeverityDot({ severity }: { severity: Severity }) {
  const t = useTranslations('Severities')
  const label = t(severity)

  return (
    <TextTooltip label={label}>
      <span className="grid h-5 shrink-0 place-items-center">
        <span aria-hidden="true" className={cn('size-2 rounded-full', DOT_CLASSES[severity])} />
        <span className="sr-only">{label}</span>
      </span>
    </TextTooltip>
  )
}
