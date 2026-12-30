import type { SetAside } from '@src/domain/setAside'
import type { DatabaseSession } from './client'

export async function readSetAsides(database: DatabaseSession): Promise<SetAside[]> {
  return database.orm.public.SetAside.select(
    'actionId',
    'level',
    'knownAdvisories',
    'until',
    'reason',
  ).all()
}

export async function saveSetAside(
  database: DatabaseSession,
  { actionId, knownAdvisories, ...outcome }: SetAside,
): Promise<void> {
  const values = { ...outcome, knownAdvisories: [...knownAdvisories] }
  await database.orm.public.SetAside.upsert({ create: { actionId, ...values }, update: values })
}

export async function deleteSetAside(database: DatabaseSession, actionId: string): Promise<void> {
  await database.orm.public.SetAside.where({ actionId }).deleteAll()
}
