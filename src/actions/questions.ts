'use server'

import { requireOwner } from '@src/access/requireOwner'
import {
  answerQuestion,
  attachQuestion,
  detachQuestion,
  dismissQuestion,
  reopenQuestion,
} from '@src/db/questions'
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

const ATTACHMENT = z.object({ id: ID, projectServiceId: ID })

export async function linkVariable(input: z.input<typeof ANSWER>): Promise<ActionResult> {
  await requireOwner()
  return runAction(ANSWER, input, (database, { id, name, ...values }) =>
    answerQuestion(database, id, { serviceName: name, ...values }),
  )
}

export async function attachVariable(input: z.input<typeof ATTACHMENT>): Promise<ActionResult> {
  await requireOwner()
  return runAction(ATTACHMENT, input, (database, { id, projectServiceId }) =>
    attachQuestion(database, id, projectServiceId),
  )
}

export async function detachVariable(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, detachQuestion)
}

export async function dismissVariable(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, dismissQuestion)
}

export async function reopenVariable(input: string): Promise<ActionResult> {
  await requireOwner()
  return runAction(ID, input, reopenQuestion)
}
