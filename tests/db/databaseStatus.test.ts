import { inspect } from 'node:util'
import { connectDatabase } from '@src/db/client'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { afterEach, describe, expect, it, vi } from 'vitest'

const TEST_DATABASE_URL = process.env['TEST_DATABASE_URL'] ?? ''

afterEach(() => {
  vi.restoreAllMocks()
})

describe('readDatabaseStatus', () => {
  it('reports a missing configuration', async () => {
    expect(await readDatabaseStatus(undefined)).toEqual({ state: 'unconfigured' })
  })

  it('reads the version of a standard PostgreSQL', async () => {
    const database = connectDatabase(TEST_DATABASE_URL)

    const status = await readDatabaseStatus(database)
    await database.close()

    expect(status).toEqual({ state: 'ready', version: expect.stringMatching(/^\d+\.\d+/) })
  })

  it('reports a failed connection without logging its password', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const database = connectDatabase('postgresql://astro:hidden@127.0.0.1:1/astro')

    const status = await readDatabaseStatus(database)
    await database.close()

    expect(status).toEqual({ state: 'failed', code: 'ECONNREFUSED' })
    expect(log).toHaveBeenCalledOnce()
    expect(inspect(log.mock.calls)).not.toContain('hidden')
  })
})
