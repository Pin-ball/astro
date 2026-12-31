import { ConnectionSteps } from '@src/components/connectors/ConnectionSteps'
import { isGuidedPlatform } from '@src/components/connectors/connectionGuides'
import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { ProjectIcon } from '@src/components/icons/ProjectIcon'
import { OpenQuestion } from '@src/components/links/OpenQuestion'
import { ServiceLinkRow } from '@src/components/links/ServiceLinkRow'
import { PackageRow } from '@src/components/security/PackageRow'
import { UpdateCommandLine } from '@src/components/security/UpdateCommandLine'
import { DeliveryPath } from '@src/components/versions/DeliveryPath'
import type { RequiredAction } from '@src/domain/attention'
import { createUntrackCommand } from '@src/domain/createUntrackCommand'
import type { Project } from '@src/domain/project'
import { activeLinks } from '@src/domain/projectService'
import type { KnownService } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import { DependencyFixes } from './DependencyFixes'
import { FileRow } from './FileRow'

type ActionContentProps = {
  readonly action: RequiredAction
  readonly project: Project | undefined
  readonly services: readonly KnownService[]
}

export function ActionContent({ action, project, services }: ActionContentProps) {
  const t = useTranslations('ToDo')

  switch (action.kind) {
    case 'dependencyUpdate':
      return <DependencyFixes occurrences={action.occurrences} />
    case 'runtimeUpdate':
      return (
        <Block title={t('affectedProjects')} count={action.projects.length}>
          <Card>
            {action.projects.map(({ id, name, look }) => (
              <CardRow key={id} href={PATHS.projects.detail(id)}>
                <ProjectIcon look={look} />
                <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
              </CardRow>
            ))}
          </Card>
        </Block>
      )
    case 'committedEnv':
      return (
        <>
          <Block title={t('fix')}>
            <div className="grid gap-2">
              <UpdateCommandLine
                command={{ text: createUntrackCommand(action.file.path), canBeMajor: false }}
                hasShortcut
              />
              <p className="text-muted-foreground">{t('committedEnvFix')}</p>
            </div>
          </Block>
          <Block title={t('location')}>
            <Card>
              <FileRow {...action.file} repository={action.repository.fullName} />
            </Card>
          </Block>
        </>
      )
    case 'competingLockfiles':
      return (
        <Block title={t('fix')}>
          <p className="text-muted-foreground mb-3">{t('competingLockfilesFix')}</p>
          <Card>
            {action.files.map(({ path, url }) => (
              <FileRow key={path} path={path} url={url} repository={action.repository.fullName} />
            ))}
          </Card>
        </Block>
      )
    case 'failedWorkflow':
      return (
        <Block title={t('location')}>
          <Card>
            <FileRow path={action.workflow.path} repository={action.repository.fullName} />
          </Card>
        </Block>
      )
    case 'pendingFix':
      return (
        <>
          {project && <DeliveryPath project={project} />}
          <Block title={t('packages')} count={action.packages.length}>
            <Card>
              {action.packages.map((alert) => (
                <PackageRow key={`${alert.name}@${alert.version}`} alert={alert} />
              ))}
            </Card>
          </Block>
        </>
      )
    case 'failedDeployment':
    case 'inactivity':
      return project && <DeliveryPath project={project} />
    case 'missingLink':
    case 'unknownUsage':
      return (
        <Block title={t('answer')}>
          <Card>
            <ServiceLinkRow link={action.link} isOpenByDefault />
          </Card>
        </Block>
      )
    case 'unknownVariable':
      return (
        <Block title={t('answer')}>
          <Card>
            <OpenQuestion
              question={action.question}
              links={activeLinks(project?.links ?? [])}
              services={services}
            />
          </Card>
        </Block>
      )
    case 'tokenExpiry':
      return (
        isGuidedPlatform(action.platform) && (
          <Block title={t('fix')}>
            <ConnectionSteps platform={action.platform} />
          </Block>
        )
      )
  }
}
