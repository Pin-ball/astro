import type { PackageAlert } from '@src/domain/security'
import { shortenTitle } from '@src/domain/vulnerability'
import { AdvisoryCount } from './AdvisoryCount'
import { AdvisoryList } from './AdvisoryList'
import { AlertRow } from './AlertRow'
import { SeverityDot } from './SeverityDot'
import { useVersionLabel } from './useVersionLabel'

export function PackageRow({ alert }: { alert: PackageAlert }) {
  const labelOfVersion = useVersionLabel()
  const { name, advisories, severity } = alert
  const [worstAdvisory] = advisories

  return (
    <AlertRow
      isNested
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
      <AdvisoryList alert={alert} />
    </AlertRow>
  )
}
