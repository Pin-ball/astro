import { globSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

const runStep = vi.hoisted(() => vi.fn())

vi.mock('server-only', () => ({}))
vi.mock('@src/access/requireOwner', () => ({ isOwner: async () => false }))
vi.mock('@src/db/server', () => ({ database: {} }))
vi.mock('@src/scan/runStep', () => ({ runStep }))
vi.mock('@src/scan/server', () => ({ connectors: [], security: {} }))

const OPEN_ROUTES = ['auth/callback/github/route.ts']
const API_FOLDER = resolve(import.meta.dirname, '../../src/app/api')

const protectedRoutes = globSync('**/route.ts', { cwd: API_FOLDER }).filter(
  (file) => !OPEN_ROUTES.includes(file),
)

describe('route handlers', () => {
  it.each(protectedRoutes)('%s refuses anyone but the owner', async (file) => {
    const handlers: Record<string, unknown> = await import(resolve(API_FOLDER, file))

    for (const handler of Object.values(handlers)) {
      if (typeof handler !== 'function') throw new Error('Only handlers can be exported here')

      const response: Response = await handler(new Request('http://127.0.0.1/api'), {
        params: Promise.resolve({ id: 'any' }),
      })
      expect(response.status).toBe(401)
    }
    expect(runStep).not.toHaveBeenCalled()
  })

  it('cover at least one protected route', () => {
    expect(protectedRoutes).not.toEqual([])
  })
})
