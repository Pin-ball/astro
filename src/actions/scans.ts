'use server'

import { requireOwner } from '@src/access/requireOwner'
import { startScan } from '@src/db/scans'
import { connectors } from '@src/scan/server'
import { trackRepositories } from '@src/scan/trackRepositories'
import { z } from 'zod'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const REPOSITORY_CHOICES = z.array(
  z.object({ platform: z.string(), externalIds: z.array(z.string()) }),
)

export async function launchScan(): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(z.void(), undefined, startScan)
}

export async function chooseRepositories(
  input: z.input<typeof REPOSITORY_CHOICES>,
): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(REPOSITORY_CHOICES, input, async (database, choices) => {
    await trackRepositories(database, connectors, choices)

    return startScan(database)
  })
}
