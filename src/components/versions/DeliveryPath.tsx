import { editProject } from '@src/actions/projects'
import { Card } from '@src/components/detail/Card'
import { SourceHint } from '@src/components/detail/SourceHint'
import { RevertButton } from '@src/components/forms/RevertButton'
import { ExternalLink } from '@src/components/ui/ExternalLink'
import { useAge } from '@src/components/ui/useAge'
import { findProduction, hasFailedOrPendingDeployment, isUpToDate } from '@src/domain/deployment'
import type { Project } from '@src/domain/project'
import { findServiceName, isHosted, repositoryUrl } from '@src/domain/project'
import { GitBranch, Globe, Server } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { DeliveryStep } from './DeliveryStep'
import { EnvironmentRow } from './EnvironmentRow'
import { UnreleasedCommits } from './UnreleasedCommits'

export function DeliveryPath({ project }: { project: Project }) {
  const t = useTranslations()
  const ageOf = useAge('long')
  const { id, address, repositories } = project
  const environments = repositories.flatMap((repository) =>
    repository.environments.map((environment) => ({ repository, environment })),
  )
  const production = findProduction(environments.map(({ environment }) => environment))
  const online = production?.online
  const siteUrl = address.value ? `https://${address.value}` : online?.url
  const detailedEnvironments = environments.filter(
    ({ environment }) => environment !== production || hasFailedOrPendingDeployment(environment),
  )
  const isDeployed = isHosted(project) || production !== null
  if (repositories.length === 0 && !isDeployed && !siteUrl) return null

  return (
    <>
      <div className="mt-6">
        <Card>
          <li>
            <ol
              aria-label={t('Versions.title')}
              className="divide-divider flex divide-x @max-[720px]:flex-col @max-[720px]:divide-x-0 @max-[720px]:divide-y"
            >
              {repositories.map(({ id: repositoryId, fullName, folder }) => {
                const url = repositoryUrl(project, fullName)
                const name = folder ? `${fullName}/${folder}` : fullName

                return (
                  <DeliveryStep
                    key={`${repositoryId}/${folder}`}
                    icon={<GitBranch />}
                    label={t('Usages.repository')}
                  >
                    {url ? <ExternalLink href={url}>{name}</ExternalLink> : name}
                  </DeliveryStep>
                )
              })}
              {isDeployed && (
                <DeliveryStep
                  icon={<Server />}
                  label={findServiceName(project, 'hosting') ?? t('Usages.hosting')}
                  hint={<SourceHint source={t('Versions.source')} />}
                >
                  {online ? (
                    <ExternalLink href={online.commitUrl}>{ageOf(online.createdAt)}</ExternalLink>
                  ) : (
                    t('Versions.unknown')
                  )}
                </DeliveryStep>
              )}
              {siteUrl && (
                <DeliveryStep
                  icon={<Globe />}
                  label={findServiceName(project, 'domain') ?? t('Versions.address')}
                >
                  <ExternalLink href={siteUrl}>{siteUrl.replace('https://', '')}</ExternalLink>
                  <RevertButton
                    field={address}
                    onRevert={(detected) => editProject({ id, address: detected })}
                  />
                </DeliveryStep>
              )}
            </ol>
          </li>
          {detailedEnvironments.map(({ repository, environment }) => (
            <EnvironmentRow
              key={`${repository.id}/${environment.name}`}
              environment={environment}
              isUpToDate={isUpToDate(environment, repository)}
              isOnlineHidden={environment === production}
            />
          ))}
        </Card>
      </div>
      {repositories.map(
        ({ id: repositoryId, unreleased }) =>
          unreleased !== null &&
          unreleased.count > 0 && <UnreleasedCommits key={repositoryId} unreleased={unreleased} />,
      )}
    </>
  )
}
