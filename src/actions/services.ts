'use server'

import { requireOwner } from '@src/access/requireOwner'
import { updateService } from '@src/db/services'
import { z } from 'zod'
import { ID, TEXT, USAGE } from './fields'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const SERVICE_VALUES = z.object({ id: ID, name: TEXT, usage: USAGE })

export async function editService(input: z.input<typeof SERVICE_VALUES>): Promise<ActionResult> {
  await requireOwner()
  return runAction(SERVICE_VALUES, input, (database, { id, ...values }) =>
    updateService(database, id, values),
  )
}
