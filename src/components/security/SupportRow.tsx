import { CardRow } from '@src/components/detail/CardRow'
import { ExternalLink } from '@src/components/ui/ExternalLink'
import { Tile } from '@src/components/ui/Tile'
import type { SupportAlert } from '@src/domain/security'
import type { RuntimeProduct } from '@src/domain/supportEnd'
import { CalendarClock } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { SeverityTag } from './SeverityTag'

const PRODUCT_NAMES: Record<RuntimeProduct, string> = { nodejs: 'Node.js', nextjs: 'Next.js' }

export function SupportRow({ alert }: { alert: SupportAlert }) {
  const t = useTranslations('Security')
  const format = useFormatter()
  const { product, version, url, endsAt, advisedVersion, severity, isOver } = alert
  const date = format.dateTime(endsAt, { dateStyle: 'long', timeZone: 'UTC' })

  return (
    <CardRow>
      <Tile>
        <CalendarClock />
      </Tile>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          <ExternalLink href={url}>
            {PRODUCT_NAMES[product]} {version}
          </ExternalLink>
        </span>
        <span className="text-muted-foreground block text-[13px]">
          {t(isOver ? 'supportEnded' : 'supportEnds', { date })}
          {advisedVersion && ` · ${t('advisedVersion', { version: advisedVersion })}`}
        </span>
      </span>
      <SeverityTag severity={severity} />
    </CardRow>
  )
}
