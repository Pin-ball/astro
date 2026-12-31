import { Tag } from '@src/components/ui/Tag'
import type { AccessTest, Connection } from '@src/domain/connection'
import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'

type ConnectionStatusProps = Pick<Connection, 'isConfigured' | 'isDisabled' | 'projectNames'> & {
  readonly tests: readonly AccessTest[]
}

export function ConnectionStatus({
  isConfigured,
  isDisabled,
  projectNames,
  tests,
}: ConnectionStatusProps) {
  const t = useTranslations('Connectors.states')

  if (isDisabled) return <Tag>{t('disabled')}</Tag>
  if (!isConfigured) {
    return <Tag tone={projectNames.length > 0 ? 'warning' : 'neutral'}>{t('missing')}</Tag>
  }
  if (tests.length === 0) return <Tag>{t('configured')}</Tag>
  if (tests.some(({ failure }) => failure !== null)) return <Tag tone="high">{t('failed')}</Tag>

  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[13px]">
      <Check className="size-3.75" />
      {t('accepted')}
    </span>
  )
}
