import type { ActionDecision, NewActionDecision } from '@src/domain/actionDecision'
import type { DatabaseSession } from './client'

export async function readActionDecisions(database: DatabaseSession): Promise<ActionDecision[]> {
  return database.orm.public.ActionDecision.select(
    'actionId',
    'level',
    'knownAdvisories',
    'until',
    'reason',
    'handledAt',
    'isFoundAgain',
  ).all()
}

export async function saveActionDecision(
  database: DatabaseSession,
  { actionId, knownAdvisories, ...outcome }: NewActionDecision,
): Promise<void> {
  const values = { ...outcome, knownAdvisories: [...knownAdvisories], isFoundAgain: false }
  await database.orm.public.ActionDecision.upsert({
    create: { actionId, ...values },
    update: values,
  })
}

export async function deleteActionDecision(
  database: DatabaseSession,
  actionId: string,
): Promise<void> {
  await database.orm.public.ActionDecision.where({ actionId }).deleteAll()
}

export async function forgetHandledActions(
  database: DatabaseSession,
  actionIds: readonly string[],
): Promise<void> {
  await database.orm.public.ActionDecision.where((row) => row.actionId.in(actionIds))
    .where((row) => row.handledAt.isNotNull())
    .deleteAll()
}

export async function returnHandledActions(
  database: DatabaseSession,
  actionIds: readonly string[],
  checkedAt: Date,
): Promise<void> {
  await database.orm.public.ActionDecision.where((row) => row.actionId.in(actionIds))
    .where((row) => row.handledAt.lt(checkedAt))
    .updateAll({ isFoundAgain: true })
}
