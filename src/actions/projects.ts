'use server'

import { requireOwner } from '@src/access/requireOwner'
import { createProject, updateProject } from '@src/db/projects'
import { parseProjectAddress } from '@src/domain/projectAddress'
import { PROJECT_COLORS, PROJECT_KINDS } from '@src/domain/projectLook'
import { PROJECT_STATES } from '@src/domain/projectState'
import { z } from 'zod'
import { ID, refusing, TEXT } from './fields'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const ADDRESS = TEXT.superRefine(refusing(parseProjectAddress))

const NEW_PROJECT = z.object({ name: TEXT, description: TEXT, address: ADDRESS })

const PROJECT_CHANGES = z.object({
  id: ID,
  name: TEXT.exactOptional(),
  description: TEXT.exactOptional(),
  address: ADDRESS.exactOptional(),
  state: z.string().pipe(z.enum(PROJECT_STATES)).exactOptional(),
  kind: z.enum(PROJECT_KINDS).exactOptional(),
  color: z.enum(PROJECT_COLORS).exactOptional(),
})

export async function addProject(
  input: z.input<typeof NEW_PROJECT>,
): Promise<ActionResult<string>> {
  await requireOwner()
  return runAction(NEW_PROJECT, input, createProject)
}

export async function editProject(input: z.input<typeof PROJECT_CHANGES>): Promise<ActionResult> {
  await requireOwner()
  return runAction(PROJECT_CHANGES, input, (database, { id, ...changes }) =>
    updateProject(database, id, changes),
  )
}
