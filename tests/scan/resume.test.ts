import type { Transaction } from '@src/db/client'
import { saveReading } from '@src/db/saveReading'
import { claimStep, readScan, startScan } from '@src/db/scans'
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
      const interruptedId = await startScan(transaction)
      await track(transaction, ['1', '2'])

      const resumedId = await startScan(transaction)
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
      const interruptedId = await startScan(transaction)
      await runStep(transaction, { connectors: CONNECTORS, security: SAFE }, interruptedId)
      await track(transaction, ['1'])

      const nextId = await startScan(transaction)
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
      await expect(startScan(transaction)).rejects.toMatchObject({ refusal: 'repository-missing' })
    }),
  )
})

describe('readScan', () => {
  it(
    'reads the latest scan, and knows the first one',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])
      const firstId = await startScan(transaction)
      const running = await readScan(transaction)
      await runStep(transaction, { connectors: CONNECTORS, security: SAFE }, firstId)
      const nextId = await startScan(transaction)

      expect(running).toMatchObject({ id: firstId, isFirst: true, finishedAt: null })
      expect(await readScan(transaction)).toMatchObject({ id: nextId, isFirst: false })
      expect(await readScan(transaction, firstId)).toMatchObject({
        id: firstId,
        finishedAt: expect.any(String),
        steps: [{ state: 'done', newLinks: 1 }],
      })
    }),
  )
})

describe('claimStep', () => {
  it(
    'gives an abandoned step again, and ignores its late result',
    inRolledBackTransaction(async (transaction) => {
      await track(transaction, ['1'])
      const scanId = await startScan(transaction)
      const claimed = await claimStep(transaction, scanId)
      if (!claimed) throw new Error('Expected a step')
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
