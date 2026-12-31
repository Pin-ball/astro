import type { Transaction } from '@src/db/client'
import { readProjects } from '@src/db/projects'
import { saveReading } from '@src/db/saveReading'
import { claimStep, readScan, readScanWindow, rescanProjects, startScan } from '@src/db/scans'
import { runStep } from '@src/scan/runStep'
import { trackRepositories } from '@src/scan/trackRepositories'
import { describe, expect, it } from 'vitest'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { createFakePlatform, fakeRepository } from './createFakePlatform'
import { SAFE } from './fakeSecurity'

const REPOSITORIES = [fakeRepository(), fakeRepository({ externalId: '2', fullName: 'owner/web' })]
const CONNECTORS = [createFakePlatform(REPOSITORIES)]

function track(transaction: Transaction, externalIds: readonly string[]): Promise<void> {
  return trackRepositories(transaction, CONNECTORS, [{ platform: 'gitlab', externalIds }])
}

function listSteps(transaction: Transaction, scanId: string) {
  return transaction.orm.public.ScanStep.where({ scanId })
    .include('repository')
    .orderBy((step) => step.id.asc())
    .all()
}

describe('startScan', () => {
  it(
    'resumes the interrupted scan with the current choice of repositories',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])
      const interruptedId = await startScan(transaction, [])
      await track(transaction, ['1', '2'])

      const resumedId = await startScan(transaction, [])
      const steps = await listSteps(transaction, resumedId)

      expect(resumedId).toBe(interruptedId)
      expect(steps).toMatchObject([
        { repository: { fullName: 'owner/app' } },
        { repository: { fullName: 'owner/web' } },
      ])
    }),
  )

  it(
    'starts a new scan when the interrupted one only waited for untracked repositories',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1', '2'])
      const interruptedId = await startScan(transaction, [])
      await runStep(transaction, { connectors: CONNECTORS, security: SAFE }, interruptedId)
      await track(transaction, ['1'])

      const nextId = await startScan(transaction, [])
      const steps = await listSteps(transaction, nextId)
      const interrupted = await transaction.orm.public.Scan.where({
        id: interruptedId,
      }).firstOrThrow()

      expect(nextId).not.toBe(interruptedId)
      expect(interrupted.finishedAt).not.toBeNull()
      expect(steps).toMatchObject([{ state: 'pending', repository: { fullName: 'owner/app' } }])
    }),
  )

  it(
    'refuses to run without repository',
    inRolledBackTransaction(async (transaction) => {
      await expect(startScan(transaction, [])).rejects.toMatchObject({
        refusal: 'repository-missing',
      })
    }),
  )
})

describe('rescanProjects', () => {
  const SOURCES = { connectors: CONNECTORS, security: SAFE }

  async function runSteps(transaction: Transaction, scanId: string): Promise<void> {
    while (await runStep(transaction, SOURCES, scanId));
  }

  async function scanTwoProjects(transaction: Transaction) {
    await track(transaction, ['1', '2'])
    await runSteps(transaction, await startScan(transaction, []))
    const scanId = await startScan(transaction, [])
    await runSteps(transaction, scanId)
    const projects = await readProjects(transaction)
    const [project] = projects.filter(({ repositories }) =>
      repositories.some(({ fullName }) => fullName === 'owner/app'),
    )
    if (!project) throw new Error('Expected a project')

    return { scanId, project }
  }

  it(
    'reads again the repositories of a project only, within the latest scan',
    inRolledBackTransaction(async (transaction) => {
      const { scanId, project } = await scanTwoProjects(transaction)
      const before = await listSteps(transaction, scanId)
      const windowBefore = await readScanWindow(transaction)
      if (!windowBefore) throw new Error('Expected two scans')

      const rescan = await rescanProjects(transaction, [project.id], [])
      const reopened = await readScan(transaction)
      await runSteps(transaction, scanId)
      const after = await listSteps(transaction, scanId)

      expect(rescan).toEqual({
        scanId,
        repositoryIds: [project.repositories[0]?.id],
        platforms: [],
      })
      expect(reopened).toMatchObject({ id: scanId, finishedAt: null })
      expect(reopened?.steps.map(({ state }) => state).toSorted()).toEqual(['done', 'pending'])
      expect(after).toHaveLength(2)
      expect(after).toContainEqual(
        before.find(({ repository }) => repository?.fullName === 'owner/web'),
      )
      expect(after.map(({ state }) => state)).toEqual(['done', 'done'])
      expect(await readScanWindow(transaction)).toEqual({
        ...windowBefore,
        finishedAt: expect.any(Date),
      })
      expect(await readScan(transaction)).toMatchObject({ finishedAt: expect.any(String) })
    }),
  )

  it(
    'joins an interrupted scan, and lets a running step finish',
    inRolledBackTransaction(async (transaction) => {
      const { project } = await scanTwoProjects(transaction)
      const scanId = await startScan(transaction, [])
      const running = await claimStep(transaction, scanId)
      const rescan = await rescanProjects(transaction, [project.id], [])
      const steps = await listSteps(transaction, scanId)

      expect(running?.repository?.fullName).toBe('owner/app')
      expect(rescan.scanId).toBe(scanId)
      expect(steps).toHaveLength(2)
      expect(steps).toContainEqual(expect.objectContaining({ id: running?.id, state: 'running' }))
    }),
  )

  it(
    'refuses a project without tracked repository',
    inRolledBackTransaction(async (transaction) => {
      const { project } = await scanTwoProjects(transaction)
      await track(transaction, ['2'])

      await expect(rescanProjects(transaction, [project.id], [])).rejects.toMatchObject({
        refusal: 'repository-missing',
      })
    }),
  )
})

describe('readScan', () => {
  it(
    'reads the latest scan, and knows the first one',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])
      const firstId = await startScan(transaction, [])
      const running = await readScan(transaction)
      await runStep(transaction, { connectors: CONNECTORS, security: SAFE }, firstId)
      const nextId = await startScan(transaction, [])

      expect(running).toMatchObject({ id: firstId, isFirst: true, finishedAt: null })
      expect(await readScan(transaction)).toMatchObject({ id: nextId, isFirst: false })
      expect(await readScan(transaction, firstId)).toMatchObject({
        id: firstId,
        finishedAt: expect.any(String),
        steps: [{ state: 'done', newServices: 1 }],
      })
    }),
  )
})

describe('claimStep', () => {
  it(
    'gives an abandoned step again, and ignores its late result',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])
      const scanId = await startScan(transaction, [])
      const claimed = await claimStep(transaction, scanId)
      if (!claimed?.repository) throw new Error('Expected a step')
      const tooEarly = await claimStep(transaction, scanId)

      const startedAt = new Date(Date.now() - 10 * 60 * 1000)
      const abandoned = { ...claimed, startedAt }
      await transaction.orm.public.ScanStep.where({ id: claimed.id }).updateFirst({ startedAt })
      const retried = await claimStep(transaction, scanId)
      await saveReading(transaction, abandoned, {
        ...fakeRepository({ fullName: 'owner/late' }),
        services: [],
        unknownVariables: [],
        environments: [],
        unreleased: null,
        kind: null,
        audit: { kind: 'impossible' },
        supportEnds: [],
        pendingFixes: [],
        flaggedFiles: [],
        failedWorkflows: null,
        isCodePartial: false,
      })

      expect(tooEarly).toBeUndefined()
      expect(retried).toMatchObject({ id: claimed.id })
      expect(await listSteps(transaction, scanId)).toMatchObject([
        { state: 'running', repository: { fullName: 'owner/app' } },
      ])
    }),
  )
})

describe('trackRepositories', () => {
  it(
    'keeps the project of a repository no longer tracked, and takes it back',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1', '2'])
      await track(transaction, ['2'])
      const untracked = await transaction.orm.public.Repository.where({ isTracked: false }).all()
      await track(transaction, ['1', '2'])

      expect(untracked).toMatchObject([{ fullName: 'owner/app' }])
      expect(await transaction.orm.public.Repository.where({ isTracked: true }).all()).toHaveLength(
        2,
      )
      expect(await transaction.orm.public.Project.all()).toHaveLength(2)
    }),
  )

  it(
    'refuses to stop tracking every repository',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])

      await expect(track(transaction, [])).rejects.toMatchObject({ refusal: 'repository-missing' })
    }),
  )

  it(
    'refuses a repository the platform does not offer',
    inRolledBackTransaction(async (transaction) => {
      await expect(track(transaction, ['1', 'unknown'])).rejects.toMatchObject({
        refusal: 'not-found',
      })
    }),
  )
})
