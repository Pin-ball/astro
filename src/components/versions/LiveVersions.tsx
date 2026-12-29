import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { SourceHint } from '@src/components/detail/SourceHint'
import { isUpToDate } from '@src/domain/deployment'
import type { Project } from '@src/domain/project'
import { isHosted } from '@src/domain/project'
import { useTranslations } from 'next-intl'
import { EnvironmentRow } from './EnvironmentRow'
import { UnreleasedCommits } from './UnreleasedCommits'

export function LiveVersions({ project }: { project: Project }) {
  const t = useTranslations('Versions')
  const rows = project.repositories.flatMap((repository) =>
    repository.environments.map((environment) => (
      <EnvironmentRow
        key={`${repository.id}/${environment.name}`}
        environment={environment}
        isUpToDate={isUpToDate(environment, repository)}
      />
    )),
  )
  if (rows.length === 0 && !isHosted(project)) return null

  return (
    <>
      <Block title={t('title')} hint={<SourceHint source={t('source')} />}>
        {rows.length > 0 ? (
          <Card>{rows}</Card>
        ) : (
          <p className="text-muted-foreground">{t('unknown')}</p>
        )}
      </Block>
      {project.repositories.map(
        ({ id, unreleased }) =>
          unreleased !== null &&
          unreleased.count > 0 && <UnreleasedCommits key={id} unreleased={unreleased} />,
      )}
    </>
  )
}
