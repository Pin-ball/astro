import { Tile } from '@src/components/ui/Tile'
import { listUpdateCommands } from '@src/domain/dependencies/updateCommands'
import type { DependencyAlert } from '@src/domain/security'
import { ShieldAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { AdvisoryCount } from './AdvisoryCount'
import { AdvisoryList } from './AdvisoryList'
import { AlertRow } from './AlertRow'
import { PackageCount } from './PackageCount'
import { PackageRow } from './PackageRow'
import { SeverityTag } from './SeverityTag'
import { UpdateCommandLine } from './UpdateCommandLine'
import { useVersionLabel } from './useVersionLabel'

export function DependencyRow({ alert }: { alert: DependencyAlert }) {
  const t = useTranslations()
  const labelOfVersion = useVersionLabel()
  const { name, severity, packages, advisoryCount } = alert
  const [worstPackage] = packages
  const onlyPackage = packages.length === 1 ? worstPackage : undefined
  const packageNames = [...new Set(packages.map((item) => item.name))]

  function describePackages(): string {
    if (!onlyPackage) return packageNames.join(', ')

    const version = labelOfVersion(onlyPackage)

    return onlyPackage.name === name ? version : `${onlyPackage.name} ${version}`
  }

  return (
    <AlertRow
      summary={
        <>
          <Tile>
            <ShieldAlert />
          </Tile>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{name}</span>
            <span className="text-muted-foreground block truncate text-[13px] tabular-nums">
              {describePackages()}
            </span>
          </span>
          {!onlyPackage && (
            <span className="max-sm:hidden">
              <PackageCount count={packages.length} />
            </span>
          )}
          <AdvisoryCount count={advisoryCount} />
          <SeverityTag severity={severity} />
        </>
      }
    >
      <div className="grid gap-2 pr-4 pb-3 pl-15.5 text-[13px] empty:hidden max-sm:pl-4">
        {listUpdateCommands(name, packages).map((command) => (
          <UpdateCommandLine key={command.text} command={command} />
        ))}
        {worstPackage?.reduction && (
          <p className="text-muted-foreground">
            {t(`Security.reductions.${worstPackage.reduction}`, {
              severity: t(`Severities.${worstPackage.advisedSeverity}`),
            })}
          </p>
        )}
        {onlyPackage && <AdvisoryList alert={onlyPackage} />}
      </div>
      {!onlyPackage && (
        <ul className="pb-2">
          {packages.map((item) => (
            <PackageRow key={`${item.name}@${item.version}`} alert={item} />
          ))}
        </ul>
      )}
    </AlertRow>
  )
}
