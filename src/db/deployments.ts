import type { DeployedEnvironment, Deployment } from '@src/domain/deployment'
import type { Transaction } from './client'

function findOnline<Row extends { readonly environment: string; readonly status: string }>(
  rows: readonly Row[],
  environment: string,
): Row | undefined {
  return rows.find((row) => row.environment === environment && row.status === 'succeeded')
}

function isSameDeployment(first: Deployment, second: Deployment | null): boolean {
  return first.commit === second?.commit && first.createdAt.getTime() === second.createdAt.getTime()
}

export async function saveDeployments(
  transaction: Transaction,
  repositoryId: string,
  environments: readonly DeployedEnvironment[],
): Promise<boolean> {
  const deployments = transaction.orm.public.Deployment
  const previousRows = await deployments
    .where({ repositoryId })
    .orderBy((row) => row.deployedAt.desc())
    .all()

  const rows = environments.flatMap(({ name, isProduction, latest, online, isTruncated }) => {
    const previousOnline = isTruncated ? findOnline(previousRows, name) : undefined
    const recentDeployments =
      online && !isSameDeployment(latest, online) ? [latest, online] : [latest]

    return [
      ...recentDeployments.map(({ createdAt, ...deployment }) => ({
        ...deployment,
        repositoryId,
        environment: name,
        isProduction,
        deployedAt: createdAt,
      })),
      ...(previousOnline ? [previousOnline] : []),
    ]
  })

  await deployments.where({ repositoryId }).deleteAll()
  await deployments.createAll(rows)

  return environments.some(
    ({ name, isProduction, online }) =>
      isProduction && online !== null && online.commit !== findOnline(previousRows, name)?.commit,
  )
}
