import { CardRow } from '@src/components/detail/CardRow'
import { ExternalLink } from '@src/components/ui/ExternalLink'
import { Tile } from '@src/components/ui/Tile'
import type { SupportAlert } from '@src/domain/security'
import { CalendarClock } from 'lucide-react'
import { SeverityTag } from './SeverityTag'
import { useSupportDescription } from './useSupportDescription'

export function SupportRow({ alert }: { alert: SupportAlert }) {
  const { name, detail } = useSupportDescription()(alert)

  return (
    <CardRow>
      <Tile>
        <CalendarClock />
      </Tile>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          <ExternalLink href={alert.url}>{name}</ExternalLink>
        </span>
        <span className="text-muted-foreground block text-[13px]">{detail}</span>
      </span>
      <SeverityTag severity={alert.severity} />
    </CardRow>
  )
}
