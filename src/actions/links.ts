'use server'

import { requireOwner } from '@src/access/requireOwner'
import { clearRejection, linkService, recordRejection, updateLink } from '@src/db/links'
import { LINK_ENVIRONMENTS } from '@src/domain/link'
import { z } from 'zod'
import { ID, TEXT, USAGE } from './fields'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const ENVIRONMENT = z.string().pipe(z.enum(LINK_ENVIRONMENTS))

const NEW_LINKS = z.object({
  name: TEXT,
  usage: USAGE,
  environment: ENVIRONMENT,
  projects: z.array(z.object({ projectId: ID, resource: TEXT })),
})

const LINK_CHANGES = z.object({
  id: ID,
  usage: USAGE.exactOptional(),
  resource: TEXT.exactOptional(),
  environment: ENVIRONMENT.exactOptional(),
})

export async function addLinks(input: z.input<typeof NEW_LINKS>): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(NEW_LINKS, input, (database, { name, ...values }) =>
    linkService(database, { serviceName: name, ...values }),
  )
}

export async function editLink(input: z.input<typeof LINK_CHANGES>): Promise<ActionResult> {
  await requireOwner()
  return runAction(LINK_CHANGES, input, (database, { id, ...changes }) =>
    updateLink(database, id, changes),
  )
}

export async function rejectLink(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, recordRejection)
}

export async function restoreLink(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, clearRejection)
}
