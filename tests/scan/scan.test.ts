import type { Transaction } from '@src/db/client'
import { linkService, recordRejection, updateLink } from '@src/db/links'
import { readProjects, updateProject } from '@src/db/projects'
import type { DeployedEnvironment, Deployment } from '@src/domain/deployment'
import type { ProjectLink } from '@src/domain/project'
import type { Usage } from '@src/domain/usage'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createNamedProject } from '../db/createNamedProject'
import { inRolledBackTransaction } from '../db/inRolledBackTransaction'
import type { FakeRepository } from './createFakePlatform'
import { fakeRepository } from './createFakePlatform'
import { onlyProject } from './onlyProject'
import { trackAndScan } from './trackAndScan'

const SECRET = 'xkeysib-A1b2C3d4E5f6G7h8'

const DEPLOYMENT: Deployment = {
  commit: 'online',
  status: 'succeeded',
  address: 'https://app-1a2b.vercel.app',
  createdAt: new Date('2026-12-01T10:00:00Z'),
}

const PRODUCTION: DeployedEnvironment = {
  name: 'Production',
  isProduction: true,
  latest: DEPLOYMENT,
  online: DEPLOYMENT,
  isTruncated: false,
}

async function findLink(transaction: Transaction, serviceName: string): Promise<ProjectLink> {
  const { links } = await onlyProject(transaction)
  const [link, ...others] = links.filter(({ service }) => service.name === serviceName)
  if (!link || others.length > 0) throw new Error(`Expected exactly one ${serviceName} link`)

  return link
}

async function isMissing(transaction: Transaction, serviceName: string): Promise<boolean> {
  const { id } = await findLink(transaction, serviceName)
  const link = await transaction.orm.public.Link.where({ id }).firstOrThrow()

  return link.missingSince !== null
}

function linkByHand(transaction: Transaction, projectId: string, name: string, usage: Usage) {
  return linkService(transaction, {
    serviceName: name,
    usage,
    environment: 'all',
    projects: [{ projectId, resource: '' }],
  })
}

async function readStep(transaction: Transaction, scanId: string) {
  return transaction.orm.public.ScanStep.where({ scanId }).firstOrThrow()
}

afterEach(() => vi.restoreAllMocks())

describe('first scan', () => {
  it(
    'creates the project with its services, each with its proof',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [
        fakeRepository({
          description: ' Maps ',
          address: 'https://app.example/',
          files: { '.env.example': 'PORT=\nBREVO_API_KEY=' },
          environments: [PRODUCTION],
        }),
      ])

      expect(await onlyProject(transaction)).toMatchObject({
        name: 'app',
        description: { value: 'Maps', isCorrected: false },
        address: { value: 'app.example' },
        repositories: [{ fullName: 'owner/app' }],
      })
      expect(await findLink(transaction, 'GitLab')).toMatchObject({
        usage: { value: 'repository' },
        evidence: [{ kind: 'repository', url: 'https://code.example/owner/app' }],
      })
      expect(await findLink(transaction, 'Brevo')).toMatchObject({
        usage: { value: 'email' },
        evidence: [
          { signal: 'BREVO_API_KEY', url: 'https://code.example/owner/app/first/.env.example#2' },
        ],
      })
      expect(await findLink(transaction, 'Vercel')).toMatchObject({
        evidence: [{ kind: 'deployment', commit: 'online', url: 'https://app-1a2b.vercel.app' }],
      })
    }),
  )

  it(
    'fills the manual project of the same name, and names the next one after its owner',
    inRolledBackTransaction(async (transaction) => {
      const id = await createNamedProject(transaction, 'App')
      await updateProject(transaction, id, { description: 'By hand' })

      await trackAndScan(transaction, [
        fakeRepository({ description: 'Detected' }),
        fakeRepository({ externalId: '2', fullName: 'other/app', address: 'not an address' }),
      ])

      expect(await readProjects(transaction)).toMatchObject([
        { id, name: 'App', description: { value: 'By hand', detected: 'Detected' } },
        { name: 'other-app', address: { value: null } },
      ])
    }),
  )

  it(
    'reads every template of a repository that has many',
    inRolledBackTransaction(async (transaction) => {
      const templates = Array.from({ length: 11 }, (_, index) => [`app${index}/.env.example`, ''])
      const files = { ...Object.fromEntries(templates), 'zone/.env.example': 'BREVO_API_KEY=' }

      await trackAndScan(transaction, [fakeRepository({ files })])

      expect(await findLink(transaction, 'Brevo')).toMatchObject({
        evidence: [{ file: 'zone/.env.example' }],
      })
    }),
  )
})

describe('the repository of a project', () => {
  it(
    'can neither be removed nor change usage',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [fakeRepository({})])
      const { id } = await findLink(transaction, 'GitLab')

      await expect(recordRejection(transaction, id)).rejects.toMatchObject({
        refusal: 'source-locked',
      })
      await expect(updateLink(transaction, id, { usage: 'other' })).rejects.toMatchObject({
        refusal: 'source-locked',
      })
    }),
  )

  it(
    'can be removed when it was only added by hand',
    inRolledBackTransaction(async (transaction) => {
      const projectId = await createNamedProject(transaction, 'app')
      await linkByHand(transaction, projectId, 'GitLab', 'repository')
      const { id } = await findLink(transaction, 'GitLab')

      await recordRejection(transaction, id)

      expect(await findLink(transaction, 'GitLab')).toMatchObject({ isRejected: true })
    }),
  )
})

describe('next scans', () => {
  it(
    'keep a correction, a removal and a manual link',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({
        files: { '.env.example': 'SUPABASE_DB_URL=\nBREVO_API_KEY=' },
      })
      const rescan = await trackAndScan(transaction, [repository])
      const { id: projectId } = await onlyProject(transaction)
      const supabase = await findLink(transaction, 'Supabase')
      await updateLink(transaction, supabase.id, { usage: 'auth', resource: 'users' })
      await recordRejection(transaction, (await findLink(transaction, 'Brevo')).id)
      await linkByHand(transaction, projectId, 'Stripe', 'payment')

      await rescan()

      expect(await findLink(transaction, 'Supabase')).toMatchObject({
        id: supabase.id,
        usage: { value: 'auth', detected: 'database' },
        resource: { value: 'users' },
      })
      expect(await findLink(transaction, 'Brevo')).toMatchObject({ isRejected: true })
      expect(await findLink(transaction, 'Stripe')).toMatchObject({ isManual: true })
      expect(await isMissing(transaction, 'Stripe')).toBe(false)
    }),
  )

  it(
    'mark a service that disappeared, with its last proof, until it comes back',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({ files: { '.env.example': 'BREVO_API_KEY=' } })
      const rescan = await trackAndScan(transaction, [repository])

      repository.commit = 'second'
      repository.files = {}
      const disappearance = await readStep(transaction, await rescan())
      const { evidence } = await findLink(transaction, 'Brevo')
      const wasMissing = await isMissing(transaction, 'Brevo')
      const quietScan = await readStep(transaction, await rescan())
      repository.files = { '.env.example': 'BREVO_API_KEY=' }
      const comeback = await readStep(transaction, await rescan())

      expect(disappearance).toMatchObject({ newLinks: 0, missingLinks: 1, hasNewCode: true })
      expect(evidence).toMatchObject([{ signal: 'BREVO_API_KEY', commit: 'first' }])
      expect(wasMissing).toBe(true)
      expect(quietScan).toMatchObject({ newLinks: 0, missingLinks: 0, hasNewCode: false })
      expect(comeback).toMatchObject({ newLinks: 1, missingLinks: 0 })
      expect(await isMissing(transaction, 'Brevo')).toBe(false)
    }),
  )

  it.each<Partial<FakeRepository>>([
    { isTruncated: true, files: {} },
    { files: { 'package.json': '{ broken' } },
  ])('remove nothing after a partial reading: %j', (change) =>
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({ files: { '.env.example': 'BREVO_API_KEY=' } })
      const rescan = await trackAndScan(transaction, [repository])

      Object.assign(repository, change)
      const step = await readStep(transaction, await rescan())

      expect(step).toMatchObject({ state: 'done', isPartial: true, missingLinks: 0 })
      expect(await isMissing(transaction, 'Brevo')).toBe(false)
    })(),
  )

  it(
    'keep the proof of a file that became unreadable',
    inRolledBackTransaction(async (transaction) => {
      const manifest = '{ "dependencies": { "stripe": "1" } }'
      const repository = fakeRepository({
        files: { '.env.example': 'STRIPE_SECRET_KEY=', 'package.json': manifest },
      })
      const rescan = await trackAndScan(transaction, [repository])

      repository.commit = 'second'
      repository.files['package.json'] = '{ broken'
      await rescan()

      const { evidence } = await findLink(transaction, 'Stripe')
      expect(evidence).toMatchObject([
        { file: '.env.example', commit: 'second' },
        { file: 'package.json', commit: 'first' },
      ])
    }),
  )

  it(
    'specify an open usage on the same link',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({ files: { '.env.example': 'SUPABASE_URL=' } })
      const rescan = await trackAndScan(transaction, [repository])
      const { id, usage } = await findLink(transaction, 'Supabase')
      await updateLink(transaction, id, { resource: 'users' })

      repository.files = { '.env.example': 'SUPABASE_URL=\nSUPABASE_DB_URL=' }
      await rescan()

      expect(usage.value).toBeNull()
      expect(await findLink(transaction, 'Supabase')).toMatchObject({
        id,
        usage: { value: 'database', isCorrected: false },
        resource: { value: 'users' },
      })
    }),
  )

  it(
    'prove a link added by hand instead of adding it twice',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository()
      const rescan = await trackAndScan(transaction, [repository])
      const { id: projectId } = await onlyProject(transaction)
      await linkByHand(transaction, projectId, 'Brevo', 'email')

      repository.files = { '.env.example': 'BREVO_API_KEY=' }
      await rescan()
      const proven = await findLink(transaction, 'Brevo')
      repository.files = {}
      await rescan()

      expect(proven).toMatchObject({ isManual: true, evidence: [{ signal: 'BREVO_API_KEY' }] })
      expect(await findLink(transaction, 'Brevo')).toMatchObject({ isManual: true, evidence: [] })
      expect(await isMissing(transaction, 'Brevo')).toBe(false)
    }),
  )

  it(
    'follow a renamed repository, even in a project created by hand',
    inRolledBackTransaction(async (transaction) => {
      await createNamedProject(transaction, 'App')
      const repository = fakeRepository()
      const rescan = await trackAndScan(transaction, [repository])

      Object.assign(repository, { fullName: 'owner/maps', description: 'New' })
      await rescan()

      expect(await onlyProject(transaction)).toMatchObject({
        name: 'maps',
        description: { value: 'New' },
        repositories: [{ fullName: 'owner/maps' }],
      })
    }),
  )

  it(
    'keep the known online version when the platform no longer shows it',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({ environments: [PRODUCTION] })
      const rescan = await trackAndScan(transaction, [repository])

      const latest: Deployment = {
        ...DEPLOYMENT,
        commit: 'broken',
        status: 'failed',
        createdAt: new Date('2026-12-02T10:00:00Z'),
      }
      repository.environments = [{ ...PRODUCTION, latest, online: null, isTruncated: true }]
      const failure = await readStep(transaction, await rescan())
      const wasMissing = await isMissing(transaction, 'Vercel')
      const rows = await transaction.orm.public.Deployment.orderBy((row) =>
        row.deployedAt.desc(),
      ).all()
      const fixed: Deployment = { ...latest, status: 'succeeded', commit: 'fixed' }
      repository.environments = [{ ...PRODUCTION, latest: fixed, online: fixed }]
      const recovery = await readStep(transaction, await rescan())

      expect(rows).toMatchObject([
        { commit: 'broken', status: 'failed' },
        { commit: 'online', status: 'succeeded' },
      ])
      expect(failure).toMatchObject({ isPartial: true, hasNewVersion: false, missingLinks: 0 })
      expect(wasMissing).toBe(false)
      expect(recovery).toMatchObject({ isPartial: false, hasNewVersion: true })
    }),
  )

  it(
    'recognize the kind of each project, kept when the code is only partly read',
    inRolledBackTransaction(async (transaction) => {
      const site = fakeRepository({ files: { 'index.html': '' } })
      const library = fakeRepository({ externalId: '2', fullName: 'owner/library' })
      const rescan = await trackAndScan(transaction, [site, library])

      Object.assign(site, { files: {}, isTruncated: true })
      await rescan()
      const projects = await readProjects(transaction)
      site.files = { 'public/app.webmanifest': '' }
      await rescan()
      const [updatedSite] = await readProjects(transaction)

      expect(projects.map(({ kind }) => kind.value)).toEqual(['website', null])
      expect(updatedSite?.kind.value).toBe('webApp')
      expect(new Set(projects.map(({ color }) => color)).size).toBe(2)
    }),
  )

  it(
    'show what waits for production, then nothing once it is deployed',
    inRolledBackTransaction(async (transaction) => {
      const oldestFirst = [1, 2, 3, 4, 5, 6].map((rank) => ({
        commit: `commit-${rank}`,
        title: `Change ${rank}`,
        createdAt: DEPLOYMENT.createdAt,
      }))
      const repository = fakeRepository({
        environments: [PRODUCTION],
        comparison: { count: 8, oldestFirst },
      })
      const rescan = await trackAndScan(transaction, [repository])
      const waiting = await onlyProject(transaction)

      const failed = { ...DEPLOYMENT, commit: 'broken', status: 'failed' as const }
      repository.environments = [{ ...PRODUCTION, latest: failed, online: null, isTruncated: true }]
      await rescan()
      const blocked = await onlyProject(transaction)

      repository.environments = [PRODUCTION]
      repository.commit = 'online'
      await rescan()
      const deployed = await onlyProject(transaction)

      expect(waiting.repositories).toMatchObject([
        {
          environments: [{ name: 'Production', online: { commit: 'online' } }],
          unreleased: {
            count: 8,
            comparisonUrl: 'https://code.example/owner/app/compare/online...first',
          },
        },
      ])
      expect(waiting.repositories[0]?.unreleased?.commits.map(({ title }) => title)).toEqual([
        'Change 6',
        'Change 5',
        'Change 4',
        'Change 3',
        'Change 2',
      ])
      expect(blocked.repositories).toMatchObject([{ unreleased: { count: 8 } }])
      expect(deployed.repositories).toMatchObject([{ unreleased: { count: 0, commits: [] } }])
    }),
  )

  it(
    'know nothing of what waits when the online version has left the history',
    inRolledBackTransaction(async (transaction) => {
      await trackAndScan(transaction, [
        fakeRepository({ environments: [PRODUCTION], comparison: null }),
      ])

      const { repositories } = await onlyProject(transaction)

      expect(repositories).toMatchObject([{ unreleased: null }])
    }),
  )

  it(
    'mark a missing service even when a deployment history is cut',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository({ files: { '.env.example': 'BREVO_API_KEY=' } })
      const rescan = await trackAndScan(transaction, [repository])

      repository.files = {}
      repository.environments = [{ ...PRODUCTION, online: null, isTruncated: true }]
      await rescan()

      expect(await isMissing(transaction, 'Brevo')).toBe(true)
    }),
  )

  it(
    'report the first online version of a known repository',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository()
      const rescan = await trackAndScan(transaction, [repository])

      repository.environments = [PRODUCTION]

      expect(await readStep(transaction, await rescan())).toMatchObject({ hasNewVersion: true })
    }),
  )

  it(
    'do not report a preview as a new version',
    inRolledBackTransaction(async (transaction) => {
      const repository = fakeRepository()
      const rescan = await trackAndScan(transaction, [repository])

      repository.environments = [{ ...PRODUCTION, name: 'Preview', isProduction: false }]

      expect(await readStep(transaction, await rescan())).toMatchObject({ hasNewVersion: false })
    }),
  )

  it(
    'keep the data of a repository that fails, and read the others',
    inRolledBackTransaction(async (transaction) => {
      const files = { '.env.example': 'BREVO_API_KEY=' }
      const broken = fakeRepository({ files })
      const healthy = fakeRepository({ externalId: '2', fullName: 'owner/web' })
      const rescan = await trackAndScan(transaction, [broken, healthy])

      broken.isBroken = true
      healthy.files = files
      const scanId = await rescan()

      const projects = await readProjects(transaction)
      const names = projects.map(({ links }) => links.map(({ service }) => service.name))
      const steps = await transaction.orm.public.ScanStep.where({ scanId })
        .orderBy((step) => step.id.asc())
        .all()
      const scan = await transaction.orm.public.Scan.where({ id: scanId }).firstOrThrow()

      expect(names).toEqual([
        ['GitLab', 'Brevo'],
        ['GitLab', 'Brevo'],
      ])
      expect(steps).toMatchObject([{ state: 'failed', failure: 'unavailable' }, { state: 'done' }])
      expect(scan.finishedAt).not.toBeNull()
    }),
  )
})

describe('secrets', () => {
  it(
    'never reach the database nor the logs',
    inRolledBackTransaction(async (transaction) => {
      const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const leaks = [
        `https://user:${SECRET}@app.vercel.app`,
        `https://app.vercel.app/?token=${SECRET}`,
        `https://app.vercel.app/${SECRET}`,
      ]

      await trackAndScan(transaction, [
        fakeRepository({
          description: `Key ${SECRET}`,
          address: `https://user:${SECRET}@app.example`,
          files: {
            '.env.example': `BREVO_API_KEY=${SECRET}\nSTRIPE_KEY="first\n${SECRET}=\n"`,
            [`${SECRET}/vercel.json`]: SECRET,
            'package.json': `{ "dependencies": { "stripe": "${SECRET}" } }`,
          },
          environments: leaks.map((address, index) => {
            const deployment = { ...DEPLOYMENT, address }
            return { ...PRODUCTION, name: `${index}`, latest: deployment, online: deployment }
          }),
          comparison: {
            count: 1,
            oldestFirst: [
              { commit: 'leak', title: `Use ${SECRET}`, createdAt: DEPLOYMENT.createdAt },
            ],
          },
        }),
      ])

      const { public: tables } = transaction.orm
      const rows = await Promise.all([
        tables.Project.all(),
        tables.Service.all(),
        tables.Link.all(),
        tables.Repository.all(),
        tables.Evidence.all(),
        tables.Deployment.all(),
        tables.UnreleasedCommit.all(),
        tables.ScanStep.all(),
      ])
      expect(rows.flat().length).toBeGreaterThan(12)
      expect(JSON.stringify(rows)).not.toContain(SECRET)
      expect(log).not.toHaveBeenCalled()
    }),
  )
})
