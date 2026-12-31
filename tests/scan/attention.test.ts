import { ConnectorError } from '@src/connectors/ConnectorError'
import type { SecuritySources } from '@src/connectors/contract'
import { readActionDecisions, saveActionDecision } from '@src/db/actionDecisions'
import { readTokenExpiries } from '@src/db/connectors'
import { readTrackedRepositories } from '@src/db/repositories'
import { readScan } from '@src/db/scans'
import { listActions, tokenActionId } from '@src/domain/attention'
import { canBeHandled } from '@src/domain/handledAction'
import { expect, it } from 'vitest'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { createAdvisory } from '../domain/securityFixtures'
import { fakeRepository, PRODUCTION } from './createFakePlatform'
import { SAFE } from './fakeSecurity'
import { onlyProject } from './onlyProject'
import { trackAndScan } from './trackAndScan'

function lockfile(version: string): string {
  return JSON.stringify({
    lockfileVersion: 3,
    packages: { '': { dependencies: { ws: '1' } }, 'node_modules/ws': { version } },
  })
}

function vulnerableUntilFixed(): SecuritySources & { isDown: boolean } {
  const sources = {
    ...SAFE,
    isDown: false,
    findAdvisories: async (packages) => {
      if (sources.isDown) throw new ConnectorError('unavailable')

      return packages
        .filter(({ version }) => version === '1.0.0')
        .map((installed) => ({ ...installed, advisories: [createAdvisory()] }))
    },
  } satisfies SecuritySources & { isDown: boolean }

  return sources
}

it(
  'keeps a fix pending until the version online has it',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({
      files: { 'package-lock.json': lockfile('1.0.1') },
      onlineFiles: { 'package-lock.json': lockfile('1.0.0') },
      environments: [PRODUCTION],
    })
    const security = vulnerableUntilFixed()

    async function readSecurity() {
      return (await onlyProject(transaction)).repositories[0]?.security
    }

    const scanAgain = await trackAndScan(transaction, [repository], security)
    expect(await readSecurity()).toMatchObject({
      vulnerablePackages: [],
      pendingFixes: [{ name: 'ws', version: '1.0.0', advisories: [{ id: 'GHSA-a' }] }],
    })

    security.isDown = true
    await scanAgain()
    expect(await readSecurity()).toMatchObject({ pendingFixes: [{ name: 'ws' }] })

    security.isDown = false
    repository.commit = 'online'
    await scanAgain()
    expect(await readSecurity()).toMatchObject({ pendingFixes: [] })
  }),
)

it.each([
  ['the last commit has no readable lockfile', { 'package-lock.json': 'not json' }],
  ['the flaw is still in the last commit', { 'package-lock.json': lockfile('1.0.0') }],
])('announces no pending fix when %s', async (_case, files) => {
  await inRolledBackTransaction(async (transaction) => {
    const onlineFiles = { 'package-lock.json': lockfile('1.0.0') }
    const repository = fakeRepository({ files, onlineFiles, environments: [PRODUCTION] })
    await trackAndScan(transaction, [repository], vulnerableUntilFixed())

    expect((await onlyProject(transaction)).repositories[0]?.security.pendingFixes).toEqual([])
  })()
})

it(
  'records what a repository exposes, and keeps it when a listing is cut',
  inRolledBackTransaction(async (transaction) => {
    const failedWorkflow = {
      path: '.github/workflows/ci.yml',
      name: 'CI',
      url: 'https://code.example/runs/1',
      failedAt: new Date('2026-12-02T10:00:00Z'),
    }
    const repository = fakeRepository({
      pushedAt: new Date('2026-12-03T10:00:00Z'),
      files: { '.env': '', 'web/package-lock.json': '{}', 'web/yarn.lock': '' },
      failedWorkflows: [failedWorkflow],
    })
    const expiresAt = new Date('2027-11-29T23:00:00Z')
    const scanAgain = await trackAndScan(transaction, [repository], SAFE, expiresAt)
    const [firstReading] = (await onlyProject(transaction)).repositories

    expect(firstReading).toMatchObject({
      pushedAt: repository.pushedAt,
      flaggedFiles: [
        { kind: 'committedEnv', path: '.env' },
        { kind: 'competingLockfile', path: 'web/package-lock.json' },
        { kind: 'competingLockfile', path: 'web/yarn.lock' },
      ],
      failedWorkflows: [failedWorkflow],
    })
    expect(await readTokenExpiries(transaction, [{ catalogKey: 'gitlab' }])).toEqual([
      { platform: 'gitlab', expiresAt },
    ])
    expect(await readTokenExpiries(transaction, [{ catalogKey: 'github' }])).toEqual([])

    repository.files = {}
    repository.isTruncated = true
    repository.failedWorkflows = null
    await scanAgain()
    const [secondReading] = (await onlyProject(transaction)).repositories

    expect(secondReading).toMatchObject({
      flaggedFiles: firstReading?.flaggedFiles,
      failedWorkflows: null,
    })
  }),
)

it(
  'forgets what was set aside once the action is solved',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ files: { 'package-lock.json': lockfile('1.0.0') } })
    const scanAgain = await trackAndScan(transaction, [repository], vulnerableUntilFixed())
    await saveActionDecision(transaction, {
      actionId: 'dependencyUpdate~ws',
      level: 'critical',
      knownAdvisories: ['GHSA-a'],
      until: null,
      reason: 'acceptedRisk',
      handledAt: null,
    })

    repository.commit = 'unrelated'
    await scanAgain()
    expect(await readActionDecisions(transaction)).toMatchObject([
      { actionId: 'dependencyUpdate~ws' },
    ])

    repository.commit = 'fixed'
    repository.files = { 'package-lock.json': lockfile('1.0.1') }
    await scanAgain()
    expect(await readActionDecisions(transaction)).toEqual([])
  }),
)

it(
  'keeps a handled action aside until a scan checks it, then returns or forgets it',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ files: { 'package-lock.json': lockfile('1.0.0') } })
    const security = vulnerableUntilFixed()
    const scanAgain = await trackAndScan(transaction, [repository], security)
    const markAsHandled = () =>
      saveActionDecision(transaction, {
        actionId: 'dependencyUpdate~ws',
        level: 'critical',
        knownAdvisories: ['GHSA-a'],
        until: null,
        reason: null,
        handledAt: new Date(Date.now() - 1000),
      })

    await markAsHandled()
    security.isDown = true
    await scanAgain()
    expect(await readActionDecisions(transaction)).toMatchObject([{ isFoundAgain: false }])

    security.isDown = false
    await scanAgain()
    expect(await readActionDecisions(transaction)).toMatchObject([{ isFoundAgain: true }])

    await markAsHandled()
    expect(await readActionDecisions(transaction)).toMatchObject([{ isFoundAgain: false }])

    repository.files = { 'package-lock.json': lockfile('1.0.1') }
    const scan = await readScan(transaction, await scanAgain())
    expect(await readActionDecisions(transaction)).toEqual([])
    expect(scan?.steps).toMatchObject([{ resolvedActions: 1 }])
  }),
)

it(
  'leaves alone what was marked as handled while the scan was running',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ files: { 'package-lock.json': lockfile('1.0.0') } })
    const scanAgain = await trackAndScan(transaction, [repository], vulnerableUntilFixed())
    await saveActionDecision(transaction, {
      actionId: 'dependencyUpdate~ws',
      level: 'critical',
      knownAdvisories: ['GHSA-a'],
      until: null,
      reason: null,
      handledAt: new Date(Date.now() + 60_000),
    })
    await scanAgain()

    expect(await readActionDecisions(transaction)).toMatchObject([{ isFoundAgain: false }])
  }),
)

it(
  'neither counts as resolved nor forgets what it can no longer read',
  inRolledBackTransaction(async (transaction) => {
    const failedWorkflow = { path: 'ci.yml', name: 'CI', url: '', failedAt: new Date() }
    const repository = fakeRepository({
      files: { 'package-lock.json': lockfile('1.0.0') },
      failedWorkflows: [failedWorkflow],
    })
    const scanAgain = await trackAndScan(transaction, [repository], vulnerableUntilFixed())
    const project = await onlyProject(transaction)
    const actions = listActions([project], [], new Date()).filter(canBeHandled)
    for (const { id: actionId, level } of actions) {
      await saveActionDecision(transaction, {
        actionId,
        level,
        knownAdvisories: [],
        until: null,
        reason: null,
        handledAt: new Date(Date.now() - 1000),
      })
    }

    repository.files = { 'package-lock.json': 'not json' }
    repository.failedWorkflows = null
    const scan = await readScan(transaction, await scanAgain())

    expect(scan?.steps).toMatchObject([{ resolvedActions: 0 }])
    expect(await readActionDecisions(transaction)).toMatchObject([
      { isFoundAgain: false },
      { isFoundAgain: false },
    ])
  }),
)

it.each([
  ['returns the renewal of a token that still expires soon', 5, [{ isFoundAgain: true }]],
  ['forgets the renewal of a token once done', 300, []],
])('%s', async (_case, daysLeft, expected) => {
  await inRolledBackTransaction(async (transaction) => {
    await saveActionDecision(transaction, {
      actionId: tokenActionId('gitlab'),
      level: 'high',
      knownAdvisories: [],
      until: null,
      reason: null,
      handledAt: new Date(Date.now() - 1000),
    })
    const expiresAt = new Date(Date.now() + daysLeft * 24 * 60 * 60 * 1000)
    await trackAndScan(transaction, [fakeRepository()], SAFE, expiresAt)

    expect(await readActionDecisions(transaction)).toMatchObject(expected)
  })()
})

it(
  'keeps the detection date of files and failed workflows found again',
  inRolledBackTransaction(async (transaction) => {
    const failedWorkflow = { path: 'ci.yml', name: 'CI', url: '', failedAt: new Date(0) }
    const repository = fakeRepository({ files: { '.env': '' }, failedWorkflows: [failedWorkflow] })
    const scanAgain = await trackAndScan(transaction, [repository], SAFE)
    const [before] = (await onlyProject(transaction)).repositories

    const failedAt = new Date()
    repository.commit = 'next'
    repository.failedWorkflows = [{ ...failedWorkflow, failedAt }]
    await scanAgain()
    const [after] = (await onlyProject(transaction)).repositories

    expect(after?.flaggedFiles).toMatchObject([
      { path: '.env', detectedAt: before?.flaggedFiles[0]?.detectedAt },
    ])
    expect(after?.failedWorkflows).toEqual([{ ...before?.failedWorkflows?.[0], failedAt }])
  }),
)

it(
  'reads what is online in the production that has a version',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({
      files: { 'package-lock.json': lockfile('1.0.1') },
      onlineFiles: { 'package-lock.json': lockfile('1.0.0') },
      environments: [{ ...PRODUCTION, name: 'Old production', online: null }, PRODUCTION],
    })
    await trackAndScan(transaction, [repository], vulnerableUntilFixed())

    expect((await onlyProject(transaction)).repositories[0]?.security.pendingFixes).toMatchObject([
      { name: 'ws' },
    ])
  }),
)

it(
  'keeps a pending fix when the lockfile online cannot be read, and says so',
  inRolledBackTransaction(async (transaction) => {
    const onlineFiles = { 'package-lock.json': lockfile('1.0.0') }
    const repository = fakeRepository({
      files: { 'package-lock.json': lockfile('1.0.1') },
      onlineFiles,
      environments: [PRODUCTION],
    })
    const scanAgain = await trackAndScan(transaction, [repository], vulnerableUntilFixed())

    onlineFiles['package-lock.json'] = 'not json'
    const scan = await readScan(transaction, await scanAgain())

    expect(scan?.steps).toMatchObject([{ state: 'done', isPartial: true }])
    expect((await onlyProject(transaction)).repositories[0]?.security.pendingFixes).toMatchObject([
      { name: 'ws' },
    ])
  }),
)

it(
  'scans a repository even when the expiry of the token cannot be read',
  inRolledBackTransaction(async (transaction) => {
    const failure = new ConnectorError('unavailable')
    await trackAndScan(transaction, [fakeRepository()], SAFE, failure)

    expect((await readScan(transaction))?.steps).toMatchObject([{ state: 'done' }])
  }),
)

it(
  'remembers that the CI of a scanned repository could not be read',
  inRolledBackTransaction(async (transaction) => {
    const repository = fakeRepository({ failedWorkflows: null })
    const scanAgain = await trackAndScan(transaction, [repository], SAFE)
    expect(await readTrackedRepositories(transaction)).toMatchObject([{ isCiUnread: true }])

    repository.failedWorkflows = []
    await scanAgain()
    expect(await readTrackedRepositories(transaction)).toMatchObject([{ isCiUnread: false }])
  }),
)
