import { SERVICE_ENVIRONMENTS } from '@src/domain/projectService'
import { RefusalError } from '@src/domain/refusal'
import { refuseSecrets } from '@src/domain/secrets'
import { MAX_TEXT_LENGTH } from '@src/domain/textLength'
import type { Usage } from '@src/domain/usage'
import { USAGES } from '@src/domain/usage'
import { z } from 'zod'

function refuseLongText(text: string): void {
  if (text.length > MAX_TEXT_LENGTH) throw new RefusalError('text-too-long')
}

export function refusing<Value>(check: (value: Value) => unknown) {
  return (value: Value, context: z.RefinementCtx<Value>): void => {
    try {
      check(value)
    } catch (error) {
      if (!(error instanceof RefusalError)) throw error
      context.addIssue({ code: 'custom', params: { error } })
    }
  }
}

export const ID = z.uuid()

export const ENVIRONMENT = z.string().pipe(z.enum(SERVICE_ENVIRONMENTS))

export const TEXT = z
  .string()
  .superRefine(refusing(refuseLongText))
  .superRefine(refusing(refuseSecrets))

export const USAGE = z.string().transform((value, context): Usage => {
  const usage = USAGES.find((candidate) => candidate === value)
  if (usage) return usage

  context.addIssue({ code: 'custom', params: { error: new RefusalError('usage-missing') } })
  return z.NEVER
})
