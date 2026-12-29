import type {
  DeployedEnvironment,
  DeployedRepository,
  Deployment,
  DeploymentWithUrl,
  RecordedDeployment,
  UnreleasedCommit,
  UnreleasedWork,
} from '@src/domain/deployment'
import { groupDeployments } from '@src/domain/deployment'
import type { Transaction } from './client'

type DeployedRepositoryRow = {
  readonly deployments: readonly (Omit<RecordedDeployment, 'createdAt'> & {
    readonly deployedAt: Date
  })[]
  readonly analyzedCommit: string | null
  readonly unreleasedCount: number | null
  readonly comparisonUrl: string | null
  readonly unreleasedCommits: readonly (Omit<UnreleasedCommit, 'createdAt'> & {
    readonly committedAt: Date
  })[]
}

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
  environments: readonly DeployedEnvironment<DeploymentWithUrl>[],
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

export async function saveUnreleased(
  transaction: Transaction,
  repositoryId: string,
  unreleased: UnreleasedWork | null,
): Promise<void> {
  const { Repository, UnreleasedCommit } = transaction.orm.public

  await Repository.where({ id: repositoryId }).updateFirst({
    unreleasedCount: unreleased?.count ?? null,
    comparisonUrl: unreleased?.comparisonUrl ?? null,
  })
  await UnreleasedCommit.where({ repositoryId }).deleteAll()
  await UnreleasedCommit.createAll(
    (unreleased?.commits ?? []).map(({ createdAt, ...commit }) => ({
      ...commit,
      repositoryId,
      committedAt: createdAt,
    })),
  )
}

export function describeDeployedRepository({
  analyzedCommit,
  deployments,
  unreleasedCount,
  comparisonUrl,
  unreleasedCommits,
}: DeployedRepositoryRow): DeployedRepository {
  const isCompared = unreleasedCount !== null && comparisonUrl !== null

  return {
    lastCommit: analyzedCommit,
    environments: groupDeployments(
      deployments.map(
        ({ environment, isProduction, commit, commitUrl, status, address, deployedAt }) => ({
          environment,
          isProduction,
          commit,
          commitUrl,
          status,
          address,
          createdAt: deployedAt,
        }),
      ),
    ),
    unreleased: isCompared
      ? {
          count: unreleasedCount,
          comparisonUrl,
          commits: unreleasedCommits.map(({ commit, title, url, committedAt }) => ({
            commit,
            title,
            url,
            createdAt: committedAt,
          })),
        }
      : null,
  }
}
