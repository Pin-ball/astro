import type { Connector } from '@src/connectors/contract'
import { deleteActionDecision, readActionDecisions } from '@src/db/actionDecisions'
import type { DatabaseSession } from '@src/db/client'
import { readTokenExpiries } from '@src/db/connectors'
import { readProjects } from '@src/db/projects'
import { listActions } from '@src/domain/attention'

export async function forgetSolvedActions(
  database: DatabaseSession,
  connectors: readonly Connector[],
): Promise<void> {
  const decisions = (await readActionDecisions(database)).filter(
    ({ handledAt }) => handledAt === null,
  )
  if (decisions.length === 0) return

  const projects = await readProjects(database)
  const tokens = await readTokenExpiries(database, connectors)
  const actionIds = new Set(listActions(projects, tokens, new Date()).map(({ id }) => id))

  for (const { actionId } of decisions) {
    if (!actionIds.has(actionId)) await deleteActionDecision(database, actionId)
  }
}
