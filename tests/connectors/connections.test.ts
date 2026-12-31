import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  CONNECTION_GUIDES,
  GUIDED_PLATFORMS,
  UPCOMING_PLATFORMS,
} from '@src/components/connectors/connectionGuides'
import { readConfig } from '@src/config/readConfig'
import { connectPlatforms } from '@src/connectors/registry'
import { CATALOG } from '@src/domain/catalog'
import { afterEach, expect, it, vi } from 'vitest'

const TOKENS = Object.fromEntries(
  Object.values(CONNECTION_GUIDES).map(({ variable }) => [variable, 'hidden']),
)
const ENV_EXAMPLE = readFileSync(resolve(import.meta.dirname, '../../.env.example'), 'utf8')

const fetchMock = vi.fn(async (_url: URL, _options: RequestInit) => new Response('{}'))

function connectAll() {
  vi.stubGlobal('fetch', fetchMock)
  return connectPlatforms(readConfig(TOKENS).tokens)
}

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockClear()
})

it('guides the connection of every connector, and only of those', () => {
  expect(connectAll().map(({ catalogKey }) => catalogKey)).toEqual(GUIDED_PLATFORMS)
  expect(
    [...GUIDED_PLATFORMS, ...UPCOMING_PLATFORMS].filter((platform) => !CATALOG.has(platform)),
  ).toEqual([])
})

it.each(Object.values(CONNECTION_GUIDES))('$variable is in .env.example', ({ variable }) => {
  expect(ENV_EXAMPLE).toMatch(new RegExp(`^${variable}=(?: #|$)`, 'm'))
})

it('tests each connection with a single read, never revealing the token', async () => {
  for (const connector of connectAll()) {
    fetchMock.mockClear()

    expect(await connector.testAccess()).toEqual([{ name: null, failure: null }])
    expect(fetchMock).toHaveBeenCalledOnce()

    const [url, options] = fetchMock.mock.calls[0] ?? []
    expect(url?.href).not.toContain('hidden')
    expect([...new Headers(options?.headers).values()].join()).toContain('hidden')
    expect(options?.method ?? 'GET').toBe('GET')
  }
})

it('tests every Clerk application, even when one key is refused', async () => {
  vi.stubGlobal('fetch', async (_url: URL, { headers }: RequestInit) => {
    const isRefused = new Headers(headers).get('authorization') === 'Bearer old'
    return new Response('{}', { status: isRefused ? 401 : 200 })
  })
  const { tokens } = readConfig({ CLERK_SECRET_KEYS: 'pick:new, shop:old' })
  const [clerk] = connectPlatforms(tokens)

  expect(await clerk?.testAccess()).toEqual([
    { name: 'pick', failure: null },
    { name: 'shop', failure: 'unauthorized' },
  ])
})
