import { findAdvisories } from '@src/connectors/osv/findAdvisories'
import type { InstalledPackage } from '@src/domain/dependencies/installedPackage'
import { afterEach, expect, it, vi } from 'vitest'
import { answerRequests } from './answerRequests'

const API_URL = 'https://api.osv.dev/v1'

function install(name: string, version: string): InstalledPackage {
  return { manager: 'npm', name, version, isProduction: true, dependencyPath: [name] }
}

function advise(id: string, name: string, fixedVersions: readonly string[], severity?: string) {
  return {
    id,
    aliases: ['OTHER-1', 'CVE-2026-1'],
    summary: `${id} summary`,
    affected: [
      {
        package: { name, ecosystem: 'npm' },
        ranges: [{ events: fixedVersions.flatMap((fixed) => [{ introduced: '0' }, { fixed }]) }],
      },
      { package: { name: 'other', ecosystem: 'npm' }, ranges: [{ events: [{ fixed: '1.0.1' }] }] },
    ],
    database_specific: { severity },
  }
}

afterEach(() => vi.unstubAllGlobals())

it('keeps the closest fix of each advisory, whatever its branch', async () => {
  answerRequests(API_URL, {
    '/querybatch': { body: { results: [{}, { vulns: [{ id: 'GHSA-a' }, { id: 'MAL-b' }] }] } },
    '/vulns/GHSA-a': { body: advise('GHSA-a', 'ws', ['7.5.14', '8.30.0', '8.4.0'], 'HIGH') },
    '/vulns/MAL-b': { body: { id: 'MAL-b' } },
  })

  expect(await findAdvisories([install('safe', '1.0.0'), install('ws', '8.3.0')])).toEqual([
    {
      ...install('ws', '8.3.0'),
      advisories: [
        {
          id: 'GHSA-a',
          cve: 'CVE-2026-1',
          title: 'GHSA-a summary',
          severity: 'high',
          url: 'https://github.com/advisories/GHSA-a',
          fixedVersion: '8.4.0',
        },
        {
          id: 'MAL-b',
          cve: null,
          title: 'MAL-b',
          severity: 'critical',
          url: 'https://osv.dev/vulnerability/MAL-b',
          fixedVersion: null,
        },
      ],
    },
  ])
})

it('asks for the next page, sending only names and versions', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ results: [{ vulns: [{ id: 'GHSA-a' }], next_page_token: 'next' }] }),
    )
    .mockResolvedValueOnce(Response.json({ results: [{ vulns: [{ id: 'GHSA-b' }] }] }))
    .mockImplementation(async (url: URL) =>
      Response.json(advise(url.pathname.split('/').at(-1) ?? '', 'ws', [])),
    )
  vi.stubGlobal('fetch', fetchMock)

  const [vulnerable] = await findAdvisories([install('ws', '8.3.0')])

  expect(vulnerable?.advisories.map(({ id }) => id)).toEqual(['GHSA-a', 'GHSA-b'])
  expect(fetchMock.mock.calls.slice(0, 2).map(([, { body }]) => JSON.parse(body))).toEqual([
    { queries: [{ package: { name: 'ws', ecosystem: 'npm' }, version: '8.3.0' }] },
    {
      queries: [
        { package: { name: 'ws', ecosystem: 'npm' }, version: '8.3.0', page_token: 'next' },
      ],
    },
  ])
})

it('asks nothing for a repository without packages', async () => {
  const fetchMock = answerRequests(API_URL, {})

  expect(await findAdvisories([])).toEqual([])
  expect(fetchMock).not.toHaveBeenCalled()
})
