import type { Level, RequiredAction } from './attention'
import { compareLevels, LEVELS, projectsOf } from './attention'
import { compareNames } from './compareNames'

export type ActionSummary = {
  readonly level: Level
  readonly count: number
}

type SummarizedProject = {
  readonly name: string
  readonly toDo: ActionSummary | null
}

function levelIn(action: RequiredAction, projectId: string): Level {
  if (action.kind !== 'dependencyUpdate') return action.level

  return action.occurrences.find(({ project }) => project.id === projectId)?.level ?? action.level
}

export function summarizeByProject(
  actions: readonly RequiredAction[],
): ReadonlyMap<string, ActionSummary> {
  const levels = actions.flatMap((action) =>
    projectsOf(action).map(({ id }) => ({ id, level: levelIn(action, id) })),
  )

  return new Map(
    [...Map.groupBy(levels, ({ id }) => id)].flatMap(([id, group]) =>
      group
        .toSorted(compareLevels)
        .slice(0, 1)
        .map(({ level }) => [id, { level, count: group.length }] as const),
    ),
  )
}

function rankOf({ toDo }: SummarizedProject): number {
  return toDo ? LEVELS.indexOf(toDo.level) : LEVELS.length
}

export function compareToDo(first: SummarizedProject, second: SummarizedProject): number {
  return rankOf(first) - rankOf(second) || compareNames(first, second)
}
