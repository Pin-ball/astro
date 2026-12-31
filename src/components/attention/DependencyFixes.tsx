import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { PackageRow } from '@src/components/security/PackageRow'
import { UpdateCommandLine } from '@src/components/security/UpdateCommandLine'
import type { VulnerableDependencyAction } from '@src/domain/attention'
import { useTranslations } from 'next-intl'
import { DevelopmentTag } from './DevelopmentTag'

type DependencyFixesProps = {
  readonly occurrences: readonly VulnerableDependencyAction[]
}

export function DependencyFixes({ occurrences }: DependencyFixesProps) {
  const t = useTranslations()

  const [firstCommand] = occurrences.flatMap(({ commands }) => commands)
  const isMixed = new Set(occurrences.map(({ isProduction }) => isProduction)).size > 1

  return occurrences.map(({ id, project, isProduction, commands, dependency: { packages } }) => (
    <Block
      key={id}
      title={occurrences.length > 1 ? project.name : t('ToDo.fix')}
      mark={isMixed && !isProduction && <DevelopmentTag />}
    >
      <div className="mb-3 grid gap-2 text-[13px]">
        {commands.map((command) => (
          <UpdateCommandLine
            key={command.text}
            command={command}
            hasShortcut={command === firstCommand}
          />
        ))}
        {commands.length === 0 && <p className="text-muted-foreground">{t('ToDo.unfixed')}</p>}
      </div>
      <Card>
        {packages.map((alert) => (
          <PackageRow
            key={`${alert.name}@${alert.version}`}
            alert={alert}
            isOpenByDefault={packages.length === 1}
          />
        ))}
      </Card>
    </Block>
  ))
}
