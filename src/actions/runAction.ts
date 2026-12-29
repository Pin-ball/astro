import 'server-only'
import type { Database } from '@src/db/client'
import { database } from '@src/db/server'
import type { Refusal } from '@src/domain/refusal'
import { RefusalError } from '@src/domain/refusal'
import { revalidatePath } from 'next/cache'
import type { z } from 'zod'
import type { ActionResult, Refused } from './result'

const FIELD_BY_REFUSAL: Partial<Record<Refusal, string>> = {
  'address-invalid': 'address',
  'link-exists': 'resource',
  'name-invalid': 'name',
  'name-locked': 'name',
  'name-missing': 'name',
  'name-taken': 'name',
  'project-missing': 'projects',
  'source-locked': 'usage',
  'usage-missing': 'usage',
  'usage-unsupported': 'usage',
}

function refusedInput(error: z.ZodError): Refused {
  for (const issue of error.issues) {
    const refused: unknown = issue.code === 'custom' ? issue.params?.['error'] : undefined
    if (refused instanceof RefusalError) {
      return { status: 'refused', refusal: refused.refusal, field: issue.path.join('.') }
    }
  }

  throw error
}

export async function runAction<Schema extends z.ZodType, Value>(
  schema: Schema,
  input: unknown,
  run: (database: Database, values: z.output<Schema>) => Promise<Value>,
): Promise<ActionResult<Value>> {
  if (!database) throw new Error('No database configured')

  const parsed = schema.safeParse(input)
  if (!parsed.success) return refusedInput(parsed.error)

  try {
    const value = await run(database, parsed.data)
    revalidatePath('/', 'layout')

    return { status: 'done', value }
  } catch (error) {
    if (!(error instanceof RefusalError)) throw error

    const field = error.field ?? FIELD_BY_REFUSAL[error.refusal]
    return { status: 'refused', refusal: error.refusal, field }
  }
}
