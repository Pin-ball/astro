import type { RequestHeaders } from '@src/connectors/request'
import { requestJson, requestPages } from '@src/connectors/request'
import type { DeployedEnvironment, Deployment, DeploymentStatus } from '@src/domain/deployment'
import type { GithubDeployment, GithubDeploymentState } from './schemas'
import { DEPLOYMENT_STATUSES, DEPLOYMENTS } from './schemas'

const MAX_PAGES = 5
const MAX_ENVIRONMENTS = 5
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

async function listEnvironmentNames(
  deploymentsUrl: URL,
  headers: RequestHeaders,
): Promise<string[]> {
  const url = new URL(`${deploymentsUrl}?per_page=100`)

  const deployments: GithubDeployment[] = []
  let pageCount = 0
  for await (const page of requestPages(url, headers, DEPLOYMENTS)) {
    deployments.push(...page)
    pageCount += 1
    if (pageCount === MAX_PAGES || page.some(isProduction)) break
  }

  const productionFirst = deployments.toSorted(
    (first, second) => Number(isProduction(second)) - Number(isProduction(first)),
  )

  return [...new Set(productionFirst.map(({ environment }) => environment))]
}

async function readDeployment(
  deploymentsUrl: URL,
  headers: RequestHeaders,
  { id, sha, created_at }: GithubDeployment,
): Promise<Deployment> {
  const url = new URL(`${deploymentsUrl}/${id}/statuses?per_page=1`)
  const [status] = await requestJson(url, headers, DEPLOYMENT_STATUSES)
  const address = status?.environment_url

  return {
    commit: sha,
    status: status ? STATUSES[status.state] : 'pending',
    address: address?.startsWith('https://') ? address : null,
    createdAt: created_at,
  }
}

async function readEnvironment(
  deploymentsUrl: URL,
  headers: RequestHeaders,
  name: string,
): Promise<DeployedEnvironment[]> {
  const url = new URL(deploymentsUrl)
  url.searchParams.set('environment', name)
  url.searchParams.set('per_page', String(MAX_DEPLOYMENTS_PER_ENVIRONMENT))
  const deployments = await requestJson(url, headers, DEPLOYMENTS)
  const [newest, ...older] = deployments
  if (!newest) return []

  const latest = await readDeployment(deploymentsUrl, headers, newest)

  let online = latest.status === 'succeeded' ? latest : null
  for (const candidate of older) {
    if (online) break

    const deployment = await readDeployment(deploymentsUrl, headers, candidate)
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
  headers: RequestHeaders,
): Promise<DeployedEnvironment[]> {
  const names = await listEnvironmentNames(deploymentsUrl, headers)
  const environments = await Promise.all(
    names.slice(0, MAX_ENVIRONMENTS).map((name) => readEnvironment(deploymentsUrl, headers, name)),
  )

  return environments.flat()
}
