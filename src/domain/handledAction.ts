import type { RequiredAction } from './attention'
import { listActions } from './attention'
import type { Project } from './project'
import type { RepositoryReading } from './repositoryReading'

const KINDS_WITH_OWN_ANSWER: readonly RequiredAction['kind'][] = [
  'missingLink',
  'unknownUsage',
  'unknownVariable',
  'inactivity',
]

type RepositoryScan = {
  readonly repositoryId: string
  readonly reading: RepositoryReading
  readonly before: readonly Project[]
  readonly after: readonly Project[]
  readonly now: Date
}

type ScanVerdict = {
  readonly resolvedIds: readonly string[]
  readonly remainingIds: readonly string[]
}

export function canBeHandled({ kind }: Pick<RequiredAction, 'kind'>): boolean {
  return !KINDS_WITH_OWN_ANSWER.includes(kind)
}

function isRead({ kind }: RequiredAction, reading: RepositoryReading): boolean {
  switch (kind) {
    case 'dependencyUpdate':
      return reading.audit.kind === 'done'
    case 'pendingFix':
      return reading.pendingFixes !== null
    case 'runtimeUpdate':
      return reading.supportEnds !== null
    case 'committedEnv':
    case 'competingLockfiles':
      return reading.flaggedFiles !== null
    case 'failedWorkflow':
      return reading.failedWorkflows !== null
    case 'failedDeployment':
      return true
    case 'tokenExpiry':
    case 'missingLink':
    case 'unknownUsage':
    case 'unknownVariable':
    case 'inactivity':
      return false
  }
}

function isFullyRead(action: RequiredAction, reading: RepositoryReading): boolean {
  const isAudited = reading.audit.kind === 'done' && reading.audit.isComplete

  switch (action.kind) {
    case 'dependencyUpdate':
    case 'pendingFix':
      return isAudited && isRead(action, reading)
    case 'runtimeUpdate':
      return !reading.isCodePartial && isRead(action, reading)
    case 'failedDeployment':
      return !reading.environments.some(({ isTruncated }) => isTruncated)
    default:
      return isRead(action, reading)
  }
}

function keepRepository(projects: readonly Project[], repositoryId: string): Project[] {
  return projects.map((project) => ({
    ...project,
    repositories: project.repositories.filter(({ id }) => id === repositoryId),
  }))
}

export function judgeActions({
  repositoryId,
  reading,
  before,
  after,
  now,
}: RepositoryScan): ScanVerdict {
  const currentIds = new Set(listActions(after, [], now).map(({ id }) => id))

  return {
    resolvedIds: listActions(keepRepository(before, repositoryId), [], now)
      .filter((action) => isFullyRead(action, reading) && !currentIds.has(action.id))
      .map(({ id }) => id),
    remainingIds: listActions(keepRepository(after, repositoryId), [], now)
      .filter((action) => isRead(action, reading))
      .map(({ id }) => id),
  }
}
