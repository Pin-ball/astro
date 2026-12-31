import { CollapsibleRow } from '@src/components/detail/CollapsibleRow'
import type { DependencyAlert } from '@src/domain/security'
import { Ellipsis } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { DependencyRow } from './DependencyRow'
import { PackageCount } from './PackageCount'

export function OtherDependencies({ alerts }: { alerts: readonly DependencyAlert[] }) {
  const t = useTranslations('Security')
  if (alerts.length === 0) return null

  const packageCount = alerts.flatMap(({ packages }) => packages).length

  return (
    <CollapsibleRow
      summary={
        <>
          <span className="text-muted-foreground grid w-8 shrink-0 place-items-center [&_svg]:size-4">
            <Ellipsis />
          </span>
          <span className="min-w-0 flex-1 font-medium">
            {t('otherDependencies', { count: alerts.length })}
          </span>
          <PackageCount count={packageCount} />
        </>
      }
    >
      <ul className="divide-divider bg-card divide-y border-t">
        {alerts.map((alert) => (
          <DependencyRow key={alert.name} alert={alert} />
        ))}
      </ul>
    </CollapsibleRow>
  )
}
