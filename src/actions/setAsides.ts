'use server'

import { requireOwner } from '@src/access/requireOwner'
import { deleteSetAside, saveSetAside } from '@src/db/setAsides'
import { LEVELS } from '@src/domain/attention'
import { IGNORE_REASONS } from '@src/domain/setAside'
import { z } from 'zod'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const ACTION_ID = z.string().min(1)

const SET_ASIDE = z.object({
  actionId: ACTION_ID,
  level: z.enum(LEVELS),
  knownAdvisories: z.array(z.string()).readonly(),
  until: z.date().nullable(),
  reason: z.enum(IGNORE_REASONS).nullable(),
  handledAt: z.date().nullable(),
})

export async function setAsideAction(input: z.input<typeof SET_ASIDE>): Promise<ActionResult> {
  await requireOwner()
  return runAction(SET_ASIDE, input, saveSetAside)
}

export async function restoreAction(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ACTION_ID, input, deleteSetAside)
}
