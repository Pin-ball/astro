import type { KnownFile, KnownWorkflow, RepositoryHealth } from '@src/domain/repositoryHealth'
import type { RepositoryReading } from '@src/domain/repositoryReading'
import type { Transaction } from './client'
import { compareRows } from './compareRows'

type HealthRow = {
  readonly pushedAt: Date | null
  readonly areWorkflowsRead: boolean
  readonly flaggedFiles: readonly KnownFile[]
  readonly failedWorkflows: readonly KnownWorkflow[]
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

  const now = new Date()
  if (failedWorkflows) {
    const changes = compareRows({
      previousRows: await FailedWorkflow.where({ repositoryId }).all(),
      nextRows: failedWorkflows.map((workflow) => ({ ...workflow, repositoryId })),
      keyOf: ({ path }) => path,
      now,
    })

    await FailedWorkflow.where((row) => row.id.in(changes.removedIds)).deleteAll()
    for (const { id, values } of changes.updated) {
      await FailedWorkflow.where({ id }).updateFirst(values)
    }
    await FailedWorkflow.createAll(changes.created)
  }

  if (flaggedFiles) {
    const changes = compareRows({
      previousRows: await FlaggedFile.where({ repositoryId }).all(),
      nextRows: flaggedFiles.map((file) => ({ ...file, repositoryId })),
      keyOf: ({ kind, path }) => `${kind} ${path}`,
      now,
    })

    await FlaggedFile.where((row) => row.id.in(changes.removedIds)).deleteAll()
    for (const { id, values } of changes.updated) {
      await FlaggedFile.where({ id }).updateFirst(values)
    }
    await FlaggedFile.createAll(changes.created)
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
    flaggedFiles: flaggedFiles.map(({ kind, path, url, detectedAt }) => ({
      kind,
      path,
      url,
      detectedAt,
    })),
    failedWorkflows: areWorkflowsRead
      ? failedWorkflows.map(({ path, name, url, failedAt, detectedAt }) => ({
          path,
          name,
          url,
          failedAt,
          detectedAt,
        }))
      : null,
  }
}
