'use server'

import { requireOwner } from '@src/access/requireOwner'
import { deleteActionDecision, saveActionDecision } from '@src/db/actionDecisions'
import { IGNORE_REASONS } from '@src/domain/actionDecision'
import { LEVELS } from '@src/domain/attention'
import { z } from 'zod'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const ACTION_ID = z.string().min(1)

const DECISION = z.object({
  actionId: ACTION_ID,
  level: z.enum(LEVELS),
  knownAdvisories: z.array(z.string()).readonly(),
  until: z.date().nullable(),
  reason: z.enum(IGNORE_REASONS).nullable(),
  handledAt: z.date().nullable(),
})

export async function decideAction(input: z.input<typeof DECISION>): Promise<ActionResult> {
  await requireOwner()
  return runAction(DECISION, input, saveActionDecision)
}

export async function restoreAction(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ACTION_ID, input, deleteActionDecision)
}
