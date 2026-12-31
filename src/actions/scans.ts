'use server'

import { requireOwner } from '@src/access/requireOwner'
import { rescanProjects, startScan } from '@src/db/scans'
import type { Rescan } from '@src/domain/scan'
import { connectors, resourcePlatforms } from '@src/scan/server'
import { trackRepositories } from '@src/scan/trackRepositories'
import { z } from 'zod'
import { ID } from './fields'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const REPOSITORY_CHOICES = z.array(
  z.object({ platform: z.string(), externalIds: z.array(z.string()) }),
)

const PROJECT_IDS = z.array(ID)

export async function launchScan(): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(z.void(), undefined, (database) => startScan(database, resourcePlatforms))
}

export async function launchRescan(
  input: z.input<typeof PROJECT_IDS>,
): Promise<ActionResult<Rescan>> {
  await requireOwner()
  return runAction(PROJECT_IDS, input, (database, projectIds) =>
    rescanProjects(database, projectIds, resourcePlatforms),
  )
}

export async function chooseRepositories(
  input: z.input<typeof REPOSITORY_CHOICES>,
): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(REPOSITORY_CHOICES, input, async (database, choices) => {
    await trackRepositories(database, connectors, choices)

    return startScan(database, resourcePlatforms)
  })
}
