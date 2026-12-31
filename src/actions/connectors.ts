'use server'

import { requireOwner } from '@src/access/requireOwner'
import { switchConnector } from '@src/db/connectors'
import type { AccessTest } from '@src/domain/connection'
import { canBeDisabled } from '@src/domain/connection'
import { connectors } from '@src/scan/server'
import { z } from 'zod'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const CONNECTOR_SWITCH = z.object({
  platform: z.string().refine(canBeDisabled),
  isDisabled: z.boolean(),
})

export async function testConnection(platform: string): Promise<ActionResult<AccessTest[]>> {
  await requireOwner()
  const connector = connectors.find(({ catalogKey }) => catalogKey === platform)

  return {
    status: 'done',
    value: connector ? await connector.testAccess() : [{ name: null, failure: 'unauthorized' }],
  }
}

export async function setConnectorDisabled(
  input: z.input<typeof CONNECTOR_SWITCH>,
): Promise<ActionResult> {
  await requireOwner()
  return runAction(CONNECTOR_SWITCH, input, switchConnector)
}
