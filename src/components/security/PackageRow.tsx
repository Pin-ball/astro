import { CollapsibleRow } from '@src/components/detail/CollapsibleRow'
import type { PackageAlert } from '@src/domain/security'
import { shortenTitle } from '@src/domain/vulnerability'
import { cn } from '@src/lib/cn'
import { AdvisoryCount } from './AdvisoryCount'
import { AdvisoryList } from './AdvisoryList'
import { SeverityDot } from './SeverityDot'
import { useVersionLabel } from './useVersionLabel'

type PackageRowProps = {
  readonly alert: PackageAlert
  readonly isNested?: boolean
  readonly isOpenByDefault?: boolean
}

export function PackageRow({ alert, isNested = false, isOpenByDefault = false }: PackageRowProps) {
  const labelOfVersion = useVersionLabel()
  const { name, advisories, severity } = alert
  const [worstAdvisory] = advisories

  return (
    <CollapsibleRow
      isNested={isNested}
      isOpenByDefault={isOpenByDefault}
      summary={
        <>
          <SeverityDot severity={severity} />
          <span className="min-w-0 flex-1 leading-5">
            <span className="flex flex-wrap gap-x-2.5">
              <span className="font-medium wrap-anywhere">{name}</span>
              <span className="text-muted-foreground tabular-nums">{labelOfVersion(alert)}</span>
            </span>
            {worstAdvisory && (
              <span className="text-muted-foreground block truncate group-data-panel-open:hidden">
                {shortenTitle(worstAdvisory.title, name)}
              </span>
            )}
          </span>
          <AdvisoryCount count={advisories.length} />
        </>
      }
    >
      <div className={cn(!isNested && 'pr-4 pb-3.5 pl-9.5')}>
        <AdvisoryList alert={alert} />
      </div>
    </CollapsibleRow>
  )
}
