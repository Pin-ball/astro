import type { Level, RequiredAction } from './attention'
import { compareLevels, listAdvisoryIds } from './attention'

export const IGNORE_REASONS = ['acceptedRisk', 'falseAlarm', 'notConcerned'] as const

export type IgnoreReason = (typeof IGNORE_REASONS)[number]

export type SetAsideOutcome =
  | { readonly until: Date; readonly reason: null }
  | { readonly until: null; readonly reason: IgnoreReason }

export type SetAside = {
  readonly actionId: string
  readonly level: Level
  readonly knownAdvisories: readonly string[]
  readonly until: Date | null
  readonly reason: IgnoreReason | null
}

export type SetAsideAction = {
  readonly action: RequiredAction
  readonly setAside: SetAside
}

export type SortedActions = {
  readonly pending: readonly RequiredAction[]
  readonly setAside: readonly SetAsideAction[]
}

function hasNewAdvisory({ knownAdvisories }: SetAside, action: RequiredAction): boolean {
  return listAdvisoryIds(action).some((id) => !knownAdvisories.includes(id))
}

function isInForce(setAside: SetAside, action: RequiredAction, now: Date): boolean {
  const { until } = setAside
  if (compareLevels(action, setAside) < 0) return false

  return until === null ? !hasNewAdvisory(setAside, action) : until > now
}

export function sortOutActions(
  actions: readonly RequiredAction[],
  setAsides: readonly SetAside[],
  now: Date,
): SortedActions {
  const setAsideById = new Map(setAsides.map((setAside) => [setAside.actionId, setAside]))
  const pending: RequiredAction[] = []
  const hidden: SetAsideAction[] = []

  for (const action of actions) {
    const setAside = setAsideById.get(action.id)
    if (setAside && isInForce(setAside, action, now)) hidden.push({ action, setAside })
    else pending.push(action)
  }

  return { pending, setAside: hidden }
}
