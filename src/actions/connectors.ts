'use server'

import { requireOwner } from '@src/access/requireOwner'
import type { AccessTest } from '@src/domain/connection'
import { connectors } from '@src/scan/server'
import type { ActionResult } from './result'

export async function testConnection(platform: string): Promise<ActionResult<AccessTest[]>> {
  await requireOwner()
  const connector = connectors.find(({ catalogKey }) => catalogKey === platform)

  return {
    status: 'done',
    value: connector ? await connector.testAccess() : [{ name: null, failure: 'unauthorized' }],
  }
}
