import type { Connector } from '@src/connectors/contract'
import type { DatabaseSession } from '@src/db/client'
import { readProjects } from '@src/db/projects'
import { deleteSetAside, readSetAsides } from '@src/db/setAsides'
import { readTokenExpiries } from '@src/db/tokens'
import { listActions } from '@src/domain/attention'

export async function forgetSolvedActions(
  database: DatabaseSession,
  connectors: readonly Connector[],
): Promise<void> {
  const setAsides = (await readSetAsides(database)).filter(({ handledAt }) => handledAt === null)
  if (setAsides.length === 0) return

  const projects = await readProjects(database)
  const tokens = await readTokenExpiries(database, connectors)
  const actionIds = new Set(listActions(projects, tokens, new Date()).map(({ id }) => id))

  for (const { actionId } of setAsides) {
    if (!actionIds.has(actionId)) await deleteSetAside(database, actionId)
  }
}
