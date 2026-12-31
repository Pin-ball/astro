import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Transaction } from '@src/db/client'
import { switchConnector } from '@src/db/connectors'
import { readProjects } from '@src/db/projects'
import { claimStep, readScan, rescanProjects, startScan } from '@src/db/scans'
import type { ResourceReading } from '@src/domain/resource'
import { runStep } from '@src/scan/runStep'
import { trackRepositories } from '@src/scan/trackRepositories'
import { expect, it } from 'vitest'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import { createFakePlatform, fakeRepository } from './createFakePlatform'
import { SAFE } from './fakeSecurity'

const DATABASE: ResourceReading = {
  externalId: 'main',
  name: 'astro',
  url: 'https://neon.example/main',
  state: 'active',
  region: 'eu-central-1',
  version: '18',
  stage: null,
  lastActiveAt: new Date('2026-12-27T12:00:00Z'),
  measures: [
    { metric: 'egress', value: 5_000_000_000, limit: null, resetsAt: new Date('2027-01-01') },
    { metric: 'databaseSize', value: 32_014_336, limit: 1_073_741_824, resetsAt: null },
  ],
}

function createSources(listResources: () => Promise<ResourceReading[]>) {
  const code = createFakePlatform([
    fakeRepository({ files: { '.env.example': 'NEON_API_KEY=' } }),
    fakeRepository({ externalId: '2', fullName: 'owner/web' }),
  ])
  const neon = {
    catalogKey: 'neon',
    testAccess: async () => [{ name: null, failure: null }],
    listResources,
  }

  return { connectors: [code, neon], security: SAFE }
}

type Sources = ReturnType<typeof createSources>

async function runSteps(transaction: Transaction, sources: Sources, scanId: string) {
  while (await runStep(transaction, sources, scanId));

  return readScan(transaction, scanId)
}

async function track(transaction: Transaction, { connectors }: Sources): Promise<void> {
  await trackRepositories(transaction, connectors, [
    { platform: 'gitlab', externalIds: ['1', '2'] },
  ])
}

async function scan(transaction: Transaction, sources: Sources) {
  return runSteps(transaction, sources, await startScan(transaction, ['neon']))
}

function readResources(transaction: Transaction) {
  return transaction.orm.public.Resource.include('measures', (measures) =>
    measures.orderBy((measure) => measure.metric.asc()),
  )
    .orderBy((resource) => resource.externalId.asc())
    .all()
}

it(
  'reads the resources of a platform with their measures, then what changed',
  inRolledBackTransaction(async (transaction) => {
    let readings: ResourceReading[] = [DATABASE, { ...DATABASE, externalId: 'other' }]
    const sources = createSources(async () => readings)
    await track(transaction, sources)

    const firstScan = await scan(transaction, sources)
    const first = await readResources(transaction)
    readings = [{ ...DATABASE, name: 'renamed', state: 'paused', measures: null }]
    const nextScan = await scan(transaction, sources)
    const next = await readResources(transaction)

    expect(firstScan?.finishedAt).not.toBeNull()
    expect(firstScan?.steps).toContainEqual(
      expect.objectContaining({ platform: 'neon', repositoryId: null, state: 'done' }),
    )
    expect(first).toMatchObject([
      {
        platform: 'neon',
        name: 'astro',
        missingSince: null,
        measures: [
          { metric: 'databaseSize', value: 32_014_336, limit: 1_073_741_824 },
          { metric: 'egress', value: 5_000_000_000, limit: null },
        ],
      },
      { externalId: 'other', missingSince: null },
    ])
    expect(nextScan?.steps).toContainEqual(
      expect.objectContaining({ platform: 'neon', isPartial: true }),
    )
    expect(next).toMatchObject([
      { id: first[0]?.id, name: 'renamed', state: 'paused', measures: first[0]?.measures },
      { externalId: 'other', missingSince: expect.any(Date) },
    ])
  }),
)

it(
  'keeps the known resources when the platform fails, and still reads the repositories',
  inRolledBackTransaction(async (transaction) => {
    let isDown = false
    const sources = createSources(async () => {
      if (isDown) throw new ConnectorError('unavailable')
      return [DATABASE]
    })
    await track(transaction, sources)
    await scan(transaction, sources)
    const before = await readResources(transaction)

    isDown = true
    const failedScan = await scan(transaction, sources)

    expect(failedScan?.steps.map(({ state }) => state).toSorted()).toEqual([
      'done',
      'done',
      'failed',
    ])
    expect(failedScan?.steps.find(({ platform }) => platform === 'neon')).toMatchObject({
      failure: 'unavailable',
    })
    expect(await readResources(transaction)).toEqual(before)
  }),
)

it(
  'reads again only the platforms a project uses',
  inRolledBackTransaction(async (transaction) => {
    const sources = createSources(async () => [DATABASE])
    await track(transaction, sources)
    await scan(transaction, sources)
    const projects = await readProjects(transaction)
    const user = projects.find(({ links }) =>
      links.some(({ service }) => service.catalogKey === 'neon'),
    )
    const other = projects.find(({ id }) => id !== user?.id)

    const rescan = await rescanProjects(transaction, [user?.id ?? ''], ['neon'])
    const reopened = await readScan(transaction)
    await runSteps(transaction, sources, rescan.scanId)
    const otherRescan = await rescanProjects(transaction, [other?.id ?? ''], ['neon'])

    expect(rescan.platforms).toEqual(['neon'])
    expect(reopened?.steps.filter(({ state }) => state === 'pending')).toHaveLength(2)
    expect(otherRescan.platforms).toEqual([])
  }),
)

it(
  'hides a disabled connector at once, and shows it again only once read',
  inRolledBackTransaction(async (transaction) => {
    const sources = createSources(async () => [DATABASE])
    await track(transaction, sources)
    await scan(transaction, sources)
    const [resource] = await readResources(transaction)
    const links = transaction.orm.public.ProjectService.where({
      serviceId: (await transaction.orm.public.Service.where({ catalogKey: 'neon' }).firstOrThrow())
        .id,
    })
    await links.updateAll({ resourceId: resource?.id ?? null })

    async function shownResource(): Promise<string | null | undefined> {
      const allLinks = (await readProjects(transaction)).flatMap((project) => project.links)
      return allLinks.find(({ service }) => service.catalogKey === 'neon')?.resource.value
    }

    const shown = await shownResource()
    await switchConnector(transaction, { platform: 'neon', isDisabled: true })
    const disabled = await shownResource()
    const disabledScan = await scan(transaction, sources)
    await switchConnector(transaction, { platform: 'neon', isDisabled: false })
    const enabled = await shownResource()
    await scan(transaction, sources)

    expect(shown).toBe('astro')
    expect(disabled).toBeNull()
    expect(disabledScan?.steps.map(({ platform }) => platform)).toEqual([null, null])
    expect(enabled).toBeNull()
    expect(await shownResource()).toBe('astro')
  }),
)

it(
  'saves nothing when the connector is disabled during its reading',
  inRolledBackTransaction(async (transaction) => {
    const sources = createSources(async () => {
      await switchConnector(transaction, { platform: 'neon', isDisabled: true })
      return [DATABASE]
    })
    await track(transaction, sources)

    const finishedScan = await scan(transaction, sources)

    expect(finishedScan?.finishedAt).not.toBeNull()
    expect(await readResources(transaction)).toEqual([])
  }),
)

it(
  'drops the waiting step of a platform no longer connected when a scan resumes',
  inRolledBackTransaction(async (transaction) => {
    const sources = createSources(async () => [DATABASE])
    await track(transaction, sources)
    const scanId = await startScan(transaction, ['neon'])
    await claimStep(transaction, scanId)

    const resumedId = await startScan(transaction, [])
    const resumed = await readScan(transaction, resumedId)

    expect(resumedId).toBe(scanId)
    expect(resumed?.steps.map(({ platform }) => platform)).toEqual([null, null])
  }),
)
