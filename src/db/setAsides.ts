import type { NewSetAside, SetAside } from '@src/domain/setAside'
import type { DatabaseSession } from './client'

export async function readSetAsides(database: DatabaseSession): Promise<SetAside[]> {
  return database.orm.public.SetAside.select(
    'actionId',
    'level',
    'knownAdvisories',
    'until',
    'reason',
    'handledAt',
    'isFoundAgain',
  ).all()
}

export async function saveSetAside(
  database: DatabaseSession,
  { actionId, knownAdvisories, ...outcome }: NewSetAside,
): Promise<void> {
  const values = { ...outcome, knownAdvisories: [...knownAdvisories], isFoundAgain: false }
  await database.orm.public.SetAside.upsert({ create: { actionId, ...values }, update: values })
}

export async function deleteSetAside(database: DatabaseSession, actionId: string): Promise<void> {
  await database.orm.public.SetAside.where({ actionId }).deleteAll()
}

export async function forgetHandledActions(
  database: DatabaseSession,
  actionIds: readonly string[],
): Promise<void> {
  await database.orm.public.SetAside.where((row) => row.actionId.in(actionIds))
    .where((row) => row.handledAt.isNotNull())
    .deleteAll()
}

export async function returnHandledActions(
  database: DatabaseSession,
  actionIds: readonly string[],
  checkedAt: Date,
): Promise<void> {
  await database.orm.public.SetAside.where((row) => row.actionId.in(actionIds))
    .where((row) => row.handledAt.lt(checkedAt))
    .updateAll({ isFoundAgain: true })
}
