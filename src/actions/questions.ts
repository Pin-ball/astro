'use server'

import { requireOwner } from '@src/access/requireOwner'
import { answerQuestion, dismissQuestion, reopenQuestion } from '@src/db/questions'
import { z } from 'zod'
import { ENVIRONMENT, ID, TEXT, USAGE } from './fields'
import type { ActionResult } from './result'
import { runAction } from './runAction'

const ANSWER = z.object({
  id: ID,
  name: TEXT,
  usage: USAGE,
  resource: TEXT,
  environment: ENVIRONMENT,
})

export async function linkVariable(input: z.input<typeof ANSWER>): Promise<ActionResult> {
  await requireOwner()
  return runAction(ANSWER, input, (database, { id, name, ...values }) =>
    answerQuestion(database, id, { serviceName: name, ...values }),
  )
}

export async function dismissVariable(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, dismissQuestion)
}

export async function reopenVariable(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, reopenQuestion)
}
