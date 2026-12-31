import type { RequiredAction } from './attention'
import { packagesOf } from './attention'

export type ScanWindow = {
  readonly startedAt: Date
  readonly finishedAt: Date | null
  readonly previousStartedAt: Date
}

export type ActionNews =
  { readonly kind: 'newAction' } | { readonly kind: 'newFlaws'; readonly count: number }

export type NewsSummary = {
  readonly newActions: number
  readonly newFlaws: number
}

function findDates(action: RequiredAction): (Date | null)[] {
  switch (action.kind) {
    case 'dependencyUpdate':
    case 'pendingFix': {
      const advisories = packagesOf(action).flatMap((alert) => alert.advisories)
      const sameAdvisories = Map.groupBy(advisories, ({ id }) => id)

      return [...sameAdvisories.values()].map(
        (group) => new Date(Math.min(...group.map(({ detectedAt }) => detectedAt.getTime()))),
      )
    }
    case 'committedEnv':
      return [action.file.detectedAt]
    case 'competingLockfiles':
      return [new Date(Math.max(...action.files.map(({ detectedAt }) => detectedAt.getTime())))]
    case 'failedWorkflow':
      return [action.workflow.detectedAt]
    case 'missingLink':
      return [action.link.missingSince]
    default:
      return []
  }
}

function findNews(
  action: RequiredAction,
  { startedAt, finishedAt, previousStartedAt }: ScanWindow,
): ActionNews | null {
  if (action.kind === 'failedDeployment') {
    return action.environment.latest.createdAt > previousStartedAt ? { kind: 'newAction' } : null
  }

  const dates = findDates(action)
  const count = dates.filter(
    (date) => date !== null && date >= startedAt && (finishedAt === null || date <= finishedAt),
  ).length
  if (count === 0) return null

  return count === dates.length ? { kind: 'newAction' } : { kind: 'newFlaws', count }
}

export function listNews(
  actions: readonly RequiredAction[],
  scan: ScanWindow | undefined,
): ReadonlyMap<string, ActionNews> {
  if (!scan) return new Map()

  return new Map(
    actions.flatMap((action) => {
      const news = findNews(action, scan)

      return news ? [[action.id, news] as const] : []
    }),
  )
}

export function summarizeNews(newsById: ReadonlyMap<string, ActionNews>): NewsSummary {
  const news = [...newsById.values()]

  return {
    newActions: news.filter(({ kind }) => kind === 'newAction').length,
    newFlaws: news.reduce((sum, item) => sum + (item.kind === 'newFlaws' ? item.count : 0), 0),
  }
}
