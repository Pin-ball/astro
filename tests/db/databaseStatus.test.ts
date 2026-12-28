import { inspect } from 'node:util'
import { connectDatabase } from '@src/db/client'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectTestDatabase } from './connectTestDatabase'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('readDatabaseStatus', () => {
  it('reports a missing configuration', async () => {
    expect(await readDatabaseStatus(undefined)).toEqual({ state: 'unconfigured' })
  })

  it('connects to a standard PostgreSQL', async () => {
    const database = connectTestDatabase()

    const status = await readDatabaseStatus(database)
    await database.close()

    expect(status).toEqual({ state: 'ready' })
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
