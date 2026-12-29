import { ConnectorError } from '@src/connectors/ConnectorError'
import { collectProductionFirst, httpsAddress, MAX_ENVIRONMENTS } from '@src/connectors/deployments'
import type { RequestAccess } from '@src/connectors/request'
import { requestJson, requestPages } from '@src/connectors/request'
import type { DeployedEnvironment, Deployment, DeploymentStatus } from '@src/domain/deployment'
import type { GitlabDeployment, GitlabEnvironment } from './schemas'
import { DEPLOYMENTS, ENVIRONMENTS, PROJECT_FEATURES } from './schemas'

const STATUSES: Record<GitlabDeployment['status'], DeploymentStatus | null> = {
  blocked: 'pending',
  canceled: 'failed',
  created: 'pending',
  failed: 'failed',
  running: 'pending',
  skipped: null,
  success: 'succeeded',
}

function isProduction({ tier }: GitlabEnvironment): boolean {
  return tier === 'production'
}

async function listEnvironments(
  projectUrl: URL,
  access: RequestAccess,
): Promise<GitlabEnvironment[]> {
  const url = new URL(`${projectUrl}/environments?states=available&per_page=100`)

  const environments = await collectProductionFirst(
    requestPages(url, access, ENVIRONMENTS),
    isProduction,
  )

  return environments.slice(0, MAX_ENVIRONMENTS)
}

async function listDeployments(
  projectUrl: URL,
  access: RequestAccess,
  { name, external_url }: GitlabEnvironment,
  filters: Readonly<Record<string, string>>,
): Promise<Deployment[]> {
  const url = new URL(`${projectUrl}/deployments`)
  url.search = new URLSearchParams({ environment: name, sort: 'desc', ...filters }).toString()
  const deployments = await requestJson(url, access, DEPLOYMENTS)

  return deployments.flatMap(({ sha, status, created_at }) => {
    const deploymentStatus = STATUSES[status]
    if (deploymentStatus === null) return []

    return [
      {
        commit: sha,
        status: deploymentStatus,
        address: httpsAddress(external_url),
        createdAt: created_at,
      },
    ]
  })
}

async function readEnvironment(
  projectUrl: URL,
  access: RequestAccess,
  environment: GitlabEnvironment,
): Promise<DeployedEnvironment[]> {
  const [[newest], [online]] = await Promise.all([
    listDeployments(projectUrl, access, environment, { order_by: 'id', per_page: '10' }),
    listDeployments(projectUrl, access, environment, {
      order_by: 'finished_at',
      status: 'success',
      per_page: '1',
    }),
  ])
  const latest = newest?.status === 'succeeded' ? (online ?? newest) : (newest ?? online)
  if (!latest) return []

  return [
    {
      name: environment.name,
      isProduction: isProduction(environment),
      latest,
      online: online ?? null,
      isTruncated: false,
    },
  ]
}

async function areDeploymentsEnabled(projectUrl: URL, access: RequestAccess): Promise<boolean> {
  const features = await requestJson(projectUrl, access, PROJECT_FEATURES)

  return !Object.values(features).includes('disabled')
}

export async function readEnvironments(
  projectUrl: URL,
  access: RequestAccess,
): Promise<DeployedEnvironment[]> {
  try {
    const environments = await listEnvironments(projectUrl, access)
    const readings = await Promise.all(
      environments.map((environment) => readEnvironment(projectUrl, access, environment)),
    )

    return readings.flat()
  } catch (error) {
    const isForbidden = error instanceof ConnectorError && error.failure === 'forbidden'
    if (isForbidden && !(await areDeploymentsEnabled(projectUrl, access))) return []

    throw error
  }
}
