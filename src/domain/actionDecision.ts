import type { Level, RequiredAction } from './attention'
import { compareLevels, listAdvisoryIds } from './attention'

export const IGNORE_REASONS = ['acceptedRisk', 'falseAlarm', 'notConcerned'] as const

export type IgnoreReason = (typeof IGNORE_REASONS)[number]

export type DecisionOutcome =
  | { readonly until: Date; readonly reason: null; readonly handledAt: null }
  | { readonly until: null; readonly reason: IgnoreReason; readonly handledAt: null }
  | { readonly until: null; readonly reason: null; readonly handledAt: Date }

export type ActionDecision = {
  readonly actionId: string
  readonly level: Level
  readonly knownAdvisories: readonly string[]
  readonly until: Date | null
  readonly reason: IgnoreReason | null
  readonly handledAt: Date | null
  readonly isFoundAgain: boolean
}

export type NewActionDecision = Omit<ActionDecision, 'isFoundAgain'>

export type DecidedAction = {
  readonly action: RequiredAction
  readonly decision: ActionDecision
}

export type SortedActions = {
  readonly pending: readonly RequiredAction[]
  readonly decided: readonly DecidedAction[]
  readonly foundAgainIds: readonly string[]
}

function hasNewAdvisory({ knownAdvisories }: ActionDecision, action: RequiredAction): boolean {
  return listAdvisoryIds(action).some((id) => !knownAdvisories.includes(id))
}

function isInForce(decision: ActionDecision, action: RequiredAction, now: Date): boolean {
  const { until, handledAt, isFoundAgain } = decision
  if (handledAt) return !isFoundAgain
  if (compareLevels(action, decision) < 0) return false

  return until === null ? !hasNewAdvisory(decision, action) : until > now
}

export function sortOutActions(
  actions: readonly RequiredAction[],
  decisions: readonly ActionDecision[],
  now: Date,
): SortedActions {
  const decisionById = new Map(decisions.map((decision) => [decision.actionId, decision]))
  const pending: RequiredAction[] = []
  const decided: DecidedAction[] = []

  for (const action of actions) {
    const decision = decisionById.get(action.id)
    if (decision && isInForce(decision, action, now)) decided.push({ action, decision })
    else pending.push(action)
  }

  return {
    pending,
    decided,
    foundAgainIds: pending.map(({ id }) => id).filter((id) => decisionById.get(id)?.isFoundAgain),
  }
}
