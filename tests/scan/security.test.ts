import { ConnectorError } from '@src/connectors/ConnectorError'
import type { SecuritySources } from '@src/connectors/contract'
import { expect, it } from 'vitest'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { createAdvisory } from '../domain/securityFixtures'
import { fakeRepository } from './createFakePlatform'
import { onlyProject } from './onlyProject'
import { trackAndScan } from './trackAndScan'

const LOCKFILE = JSON.stringify({
  lockfileVersion: 3,
  packages: {
    '': { dependencies: { app: '1.0.0' } },
    'node_modules/app': { version: '1.0.0', dependencies: { ws: '1.0.0' } },
    'node_modules/ws': { version: '1.0.0' },
  },
})

const EMPTY_LOCKFILE = JSON.stringify({ lockfileVersion: 3, packages: {} })

const ENDS_AT = new Date('2026-04-30T00:00:00Z')
const ADVISORIES = [
  createAdvisory(),
  createAdvisory({ id: 'GHSA-b', cve: null, fixedVersion: null }),
]

type FakeSources = {
  isDown: boolean
  readonly security: SecuritySources
}

function createSources(): FakeSources {
  const sources: FakeSources = {
    isDown: false,
    security: {
      async findAdvisories(packages) {
        if (sources.isDown) throw new ConnectorError('unavailable')

        return packages
          .filter(({ name }) => name === 'ws')
          .map((installed) => ({ ...installed, advisories: ADVISORIES }))
      },
      async findSupportEnds(runtimes) {
        if (sources.isDown) throw new ConnectorError('unavailable')

        return runtimes.map((runtime) => ({ ...runtime, endsAt: ENDS_AT, advisedVersion: '26' }))
      },
    },
  }

  return sources
}

it(
  'keeps the previous alerts while a source is down or a listing is cut, and drops them without a readable lockfile',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ files: { 'package-lock.json': LOCKFILE, '.nvmrc': '20' } })
    const sources = createSources()
    const scanAgain = await trackAndScan(transaction, [repository], sources.security)
    const [firstReading] = (await onlyProject(transaction)).repositories

    expect(firstReading?.security).toEqual({
      isAudited: true,
      vulnerablePackages: [
        {
          manager: 'npm',
          name: 'ws',
          version: '1.0.0',
          isProduction: true,
          dependencyPath: ['app', 'ws'],
          advisories: ADVISORIES.map((advisory) => ({
            ...advisory,
            detectedAt: expect.any(Date),
          })),
        },
      ],
      pendingFixes: [],
      supportEnds: [
        {
          product: 'nodejs',
          version: '20',
          url: 'https://code.example/owner/app/first/.nvmrc#null',
          endsAt: ENDS_AT,
          advisedVersion: '26',
        },
      ],
    })

    sources.isDown = true
    const scanId = await scanAgain()
    const [secondReading] = (await onlyProject(transaction)).repositories
    const step = await transaction.orm.public.ScanStep.where({ scanId }).firstOrThrow()

    expect(secondReading?.security).toEqual(firstReading?.security)
    expect(step).toMatchObject({ state: 'done', isPartial: true })

    sources.isDown = false
    repository.files = { 'other/package-lock.json': EMPTY_LOCKFILE, '.nvmrc': '22' }
    repository.isTruncated = true
    await scanAgain()
    const [truncatedReading] = (await onlyProject(transaction)).repositories

    expect(truncatedReading?.security).toEqual(firstReading?.security)

    repository.isTruncated = false
    repository.files = { 'package-lock.json': 'not json' }
    await scanAgain()
    const [lastReading] = (await onlyProject(transaction)).repositories

    expect(lastReading?.security).toEqual({
      isAudited: false,
      vulnerablePackages: [],
      pendingFixes: [],
      supportEnds: [],
    })
  }),
)

it(
  'is not audited when a lockfile cannot be read, but keeps what the others show',
  inRolledBackTransaction(async (transaction) => {
    const files = { 'web/package-lock.json': LOCKFILE, 'api/pnpm-lock.yaml': 'a: b: c' }
    await trackAndScan(transaction, [fakeRepository({ files })], createSources().security)

    const [repository] = (await onlyProject(transaction)).repositories

    expect(repository?.security).toMatchObject({
      isAudited: false,
      vulnerablePackages: [{ name: 'ws' }],
    })
  }),
)
