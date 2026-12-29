import { collectProductionFirst, httpsAddress, MAX_ENVIRONMENTS } from '@src/connectors/deployments'
import type { RequestAccess } from '@src/connectors/request'
import { requestJson, requestPages } from '@src/connectors/request'
import type { DeployedEnvironment, Deployment, DeploymentStatus } from '@src/domain/deployment'
import type { GithubDeployment, GithubDeploymentState } from './schemas'
import { DEPLOYMENT_STATUSES, DEPLOYMENTS } from './schemas'

const MAX_DEPLOYMENTS_PER_ENVIRONMENT = 10

const STATUSES: Record<GithubDeploymentState, DeploymentStatus> = {
  error: 'failed',
  failure: 'failed',
  inactive: 'replaced',
  in_progress: 'pending',
  pending: 'pending',
  queued: 'pending',
  success: 'succeeded',
  waiting: 'pending',
}

function isProduction(deployment: GithubDeployment): boolean {
  return (
    deployment.production_environment === true || /^prod(?:uction)?\b/i.test(deployment.environment)
  )
}

async function listEnvironmentNames(deploymentsUrl: URL, access: RequestAccess): Promise<string[]> {
  const url = new URL(`${deploymentsUrl}?per_page=100`)

  const deployments = await collectProductionFirst(
    requestPages(url, access, DEPLOYMENTS),
    isProduction,
  )

  return [...new Set(deployments.map(({ environment }) => environment))]
}

async function readDeployment(
  deploymentsUrl: URL,
  access: RequestAccess,
  { id, sha, created_at }: GithubDeployment,
): Promise<Deployment> {
  const url = new URL(`${deploymentsUrl}/${id}/statuses?per_page=1`)
  const [status] = await requestJson(url, access, DEPLOYMENT_STATUSES)

  return {
    commit: sha,
    status: status ? STATUSES[status.state] : 'pending',
    address: httpsAddress(status?.environment_url),
    createdAt: created_at,
  }
}

async function readEnvironment(
  deploymentsUrl: URL,
  access: RequestAccess,
  name: string,
): Promise<DeployedEnvironment[]> {
  const url = new URL(deploymentsUrl)
  url.searchParams.set('environment', name)
  url.searchParams.set('per_page', String(MAX_DEPLOYMENTS_PER_ENVIRONMENT))
  const deployments = await requestJson(url, access, DEPLOYMENTS)
  const [newest, ...older] = deployments
  if (!newest) return []

  const latest = await readDeployment(deploymentsUrl, access, newest)

  let online = latest.status === 'succeeded' ? latest : null
  for (const candidate of older) {
    if (online) break

    const deployment = await readDeployment(deploymentsUrl, access, candidate)
    if (deployment.status === 'succeeded') online = deployment
  }

  return [
    {
      name,
      isProduction: isProduction(newest),
      latest,
      online,
      isTruncated: !online && deployments.length === MAX_DEPLOYMENTS_PER_ENVIRONMENT,
    },
  ]
}

export async function readEnvironments(
  deploymentsUrl: URL,
  access: RequestAccess,
): Promise<DeployedEnvironment[]> {
  const names = await listEnvironmentNames(deploymentsUrl, access)
  const environments = await Promise.all(
    names.slice(0, MAX_ENVIRONMENTS).map((name) => readEnvironment(deploymentsUrl, access, name)),
  )

  return environments.flat()
}
