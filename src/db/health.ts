import type { FailedWorkflow, FlaggedFile, RepositoryHealth } from '@src/domain/repositoryHealth'
import type { RepositoryReading } from '@src/domain/repositoryReading'
import type { Transaction } from './client'

type HealthRow = {
  readonly pushedAt: Date | null
  readonly areWorkflowsRead: boolean
  readonly flaggedFiles: readonly FlaggedFile[]
  readonly failedWorkflows: readonly FailedWorkflow[]
}

export async function saveHealth(
  transaction: Transaction,
  repositoryId: string,
  {
    pushedAt,
    flaggedFiles,
    failedWorkflows,
  }: Pick<RepositoryReading, 'pushedAt' | 'flaggedFiles' | 'failedWorkflows'>,
): Promise<void> {
  const { Repository, FailedWorkflow, FlaggedFile } = transaction.orm.public

  await Repository.where({ id: repositoryId }).updateFirst({
    pushedAt,
    areWorkflowsRead: failedWorkflows !== null,
  })
  await FailedWorkflow.where({ repositoryId }).deleteAll()
  await FailedWorkflow.createAll(
    (failedWorkflows ?? []).map((workflow) => ({ ...workflow, repositoryId })),
  )

  if (flaggedFiles) {
    await FlaggedFile.where({ repositoryId }).deleteAll()
    await FlaggedFile.createAll(flaggedFiles.map((file) => ({ ...file, repositoryId })))
  }
}

export function describeHealth({
  pushedAt,
  areWorkflowsRead,
  flaggedFiles,
  failedWorkflows,
}: HealthRow): RepositoryHealth {
  return {
    pushedAt,
    flaggedFiles: flaggedFiles.map(({ kind, path, url }) => ({ kind, path, url })),
    failedWorkflows: areWorkflowsRead
      ? failedWorkflows.map(({ path, name, url, failedAt }) => ({ path, name, url, failedAt }))
      : null,
  }
}
