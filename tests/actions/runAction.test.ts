import { TEXT, USAGE } from '@src/actions/fields'
import { runAction } from '@src/actions/runAction'
import { RefusalError } from '@src/domain/refusal'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

const revalidatePath = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('next/cache', () => ({ revalidatePath }))
vi.mock('@src/db/server', () => ({ database: {} }))

const SCHEMA = z.object({ usage: USAGE, projects: z.array(z.object({ resource: TEXT })) })
const VALID_INPUT = { usage: 'email', projects: [{ resource: 'main account' }] }

afterEach(() => {
  revalidatePath.mockClear()
})

describe('runAction', () => {
  it('returns the result and refreshes the pages', async () => {
    const result = await runAction(SCHEMA, VALID_INPUT, async (_, { usage }) => usage)

    expect(result).toEqual({ status: 'done', value: 'email' })
    expect(revalidatePath).toHaveBeenCalledOnce()
  })

  it.each([
    ['usage-missing', 'usage', { ...VALID_INPUT, usage: '' }],
    [
      'secret',
      'projects.1.resource',
      {
        ...VALID_INPUT,
        projects: [{ resource: '' }, { resource: 'postgresql://user:password@host/base' }],
      },
    ],
    [
      'text-too-long',
      'projects.0.resource',
      { ...VALID_INPUT, projects: [{ resource: 'a'.repeat(501) }] },
    ],
  ])('names the field refused for %s, without running', async (refusal, field, input) => {
    const run = vi.fn()

    expect(await runAction(SCHEMA, input, run)).toEqual({ status: 'refused', refusal, field })
    expect(run).not.toHaveBeenCalled()
  })

  it('names the field of a refusal decided by the database', async () => {
    const result = await runAction(SCHEMA, VALID_INPUT, () =>
      Promise.reject(new RefusalError('name-taken')),
    )

    expect(result).toEqual({ status: 'refused', refusal: 'name-taken', field: 'name' })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('keeps the field named by the refusal itself', async () => {
    const result = await runAction(SCHEMA, VALID_INPUT, () =>
      Promise.reject(new RefusalError('link-exists', 'projects.1.resource')),
    )

    expect(result).toMatchObject({ status: 'refused', field: 'projects.1.resource' })
  })

  it.each([undefined, { usage: 'email' }, { ...VALID_INPUT, projects: 'all' }])(
    'rejects malformed input %j',
    async (input) => {
      await expect(runAction(SCHEMA, input, async () => undefined)).rejects.toThrow()
    },
  )
})
