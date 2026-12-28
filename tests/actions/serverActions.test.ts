import { globSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

class SignedOutError extends Error {}

vi.mock('server-only', () => ({}))
vi.mock('@src/access/requireOwner', () => ({
  requireOwner: () => Promise.reject(new SignedOutError()),
}))
vi.mock('@src/access/server', () => ({ access: undefined }))
vi.mock('@src/db/server', () => ({ database: undefined }))

const OPEN_ACTIONS = ['signIn', 'signOut']
const SOURCE_FOLDER = resolve(import.meta.dirname, '../../src')
const DIRECTIVE = /^\s*['"]use server['"]/m

const actionFiles = globSync('**/*.{ts,tsx}', { cwd: SOURCE_FOLDER })
  .map((file) => ({ file, source: readFileSync(resolve(SOURCE_FOLDER, file), 'utf8') }))
  .filter(({ source }) => DIRECTIVE.test(source))

const modules = await Promise.all(
  actionFiles.map(
    ({ file }): Promise<Record<string, unknown>> => import(resolve(SOURCE_FOLDER, file)),
  ),
)
const actions = modules.flatMap((module) => Object.entries(module))
const protectedActions = actions.filter(([name]) => !OPEN_ACTIONS.includes(name))

describe('server actions', () => {
  it('are declared by a whole file, never inside a function', () => {
    const inlineFiles = actionFiles.filter(({ source }) => !/^['"]use server['"]/.test(source))

    expect(inlineFiles.map(({ file }) => file)).toEqual([])
  })

  it('include sign-in, sign-out and at least one protected action', () => {
    const openActions = actions.map(([name]) => name).filter((name) => OPEN_ACTIONS.includes(name))

    expect(openActions.toSorted()).toEqual(OPEN_ACTIONS)
    expect(protectedActions.length).toBeGreaterThan(0)
  })

  it.each(protectedActions)('%s checks the owner before anything else', async (_, action) => {
    if (typeof action !== 'function') throw new Error('Only functions can be exported here')

    await expect(action()).rejects.toBeInstanceOf(SignedOutError)
  })
})
