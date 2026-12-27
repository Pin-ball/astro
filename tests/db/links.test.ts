import type { Transaction } from '@src/db/client'
import { linkService, rejectLink, restoreLink, updateLink } from '@src/db/links'
import { readProjects } from '@src/db/projects'
import { readServices } from '@src/db/services'
import { describe, expect, it } from 'vitest'
import { createNamedProject } from './createNamedProject'
import { inRolledBackTransaction } from './inRolledBackTransaction'

async function onlyLink(transaction: Transaction) {
  const [project] = await readProjects(transaction)
  const link = project?.links[0]
  if (project?.links.length !== 1 || !link) throw new Error('Expected exactly one link')

  return link
}

async function createDetectedLink(transaction: Transaction) {
  const projectId = await createNamedProject(transaction, 'astro')
  const service = await transaction.orm.public.Service.create({ catalogKey: 'supabase' })
  const link = await transaction.orm.public.Link.create({
    projectId,
    serviceId: service.id,
    detectionKey: 'supabase:database',
    detectedUsage: 'database',
    detectedResource: 'first-scan',
    detectedEnvironment: 'all',
  })

  return { id: link.id, projectId }
}

describe('linkService', () => {
  it(
    'creates the service once and links every project to it',
    inRolledBackTransaction(async (transaction) => {
      const astro = await createNamedProject(transaction, 'astro')
      const playhub = await createNamedProject(transaction, 'playhub')
      const choice = { serviceName: 'Plausible', usage: 'analytics', environment: 'all' } as const

      await linkService(transaction, {
        ...choice,
        projects: [{ projectId: astro, resource: ' astro.example ' }],
      })
      await linkService(transaction, {
        ...choice,
        serviceName: 'plausible',
        environment: 'production',
        projects: [{ projectId: playhub, resource: '' }],
      })

      expect(await readServices(transaction)).toMatchObject([
        {
          name: 'Plausible',
          isManual: true,
          links: [
            {
              project: { name: 'astro' },
              resource: { value: 'astro.example' },
              environment: { value: 'all' },
            },
            {
              project: { name: 'playhub' },
              resource: { value: null },
              environment: { value: 'production' },
            },
          ],
        },
      ])
    }),
  )

  it(
    'accepts a second usage of the same service and refuses the same usage twice',
    inRolledBackTransaction(async (transaction) => {
      const projectId = await createNamedProject(transaction, 'astro')
      const choice = {
        serviceName: 'GitHub',
        environment: 'all',
        projects: [{ projectId, resource: '' }],
      } as const
      await linkService(transaction, { ...choice, usage: 'repository' })
      await linkService(transaction, { ...choice, usage: 'auth' })

      const duplicate = linkService(transaction, { ...choice, usage: 'auth' })

      await expect(duplicate).rejects.toMatchObject({ refusal: 'link-exists' })
      expect(await readServices(transaction)).toMatchObject([
        { name: 'GitHub', isManual: false, links: [{}, {}] },
      ])
    }),
  )

  it(
    'links no project when one of them is refused',
    inRolledBackTransaction(async (transaction) => {
      const projectId = await createNamedProject(transaction, 'astro')

      const linking = linkService(transaction, {
        serviceName: 'Brevo',
        usage: 'email',
        environment: 'all',
        projects: [
          { projectId, resource: '' },
          { projectId: 'unknown', resource: '' },
        ],
      })

      await expect(linking).rejects.toMatchObject({ refusal: 'not-found' })
      expect(await readServices(transaction)).toEqual([])
    }),
  )

  it.each([
    [{ serviceName: 'Brevo', usage: 'database' }, '', 'usage-unsupported'],
    [{ serviceName: ' ', usage: 'email' }, '', 'name-missing'],
    [{ serviceName: 'Brevo', usage: 'email' }, 'postgresql://user:password@host/base', 'secret'],
    [{ serviceName: 'xkeysib-A1b2C3d4E5f6G7h8', usage: 'email' }, '', 'secret'],
  ] as const)('refuses %j with the resource %j', (choice, resource, refusal) =>
    inRolledBackTransaction(async (transaction) => {
      const projectId = await createNamedProject(transaction, 'astro')

      const linking = linkService(transaction, {
        ...choice,
        environment: 'all',
        projects: [{ projectId, resource }],
      })

      await expect(linking).rejects.toMatchObject({ refusal })
    })(),
  )

  it(
    'refuses a service without project',
    inRolledBackTransaction(async (transaction) => {
      const linking = linkService(transaction, {
        serviceName: 'Brevo',
        usage: 'email',
        environment: 'all',
        projects: [],
      })

      await expect(linking).rejects.toMatchObject({ refusal: 'project-missing' })
    }),
  )
})

describe('updateLink', () => {
  it(
    'keeps a correction across a scan, then follows the detected value once cleared',
    inRolledBackTransaction(async (transaction) => {
      const { id } = await createDetectedLink(transaction)
      await updateLink(transaction, id, {
        usage: 'auth',
        resource: 'corrected',
        environment: 'production',
      })
      await transaction.orm.public.Link.where({ id }).updateFirst({
        detectedResource: 'second-scan',
      })

      const corrected = await onlyLink(transaction)
      await updateLink(transaction, id, { usage: 'database', resource: '', environment: 'all' })
      const restored = await onlyLink(transaction)

      expect(corrected).toMatchObject({
        usage: { value: 'auth', detected: 'database', isCorrected: true },
        resource: { value: 'corrected', detected: 'second-scan', isCorrected: true },
        environment: { value: 'production', detected: 'all', isCorrected: true },
      })
      expect(restored).toMatchObject({
        usage: { value: 'database', isCorrected: false },
        resource: { value: 'second-scan', isCorrected: false },
        environment: { value: 'all', isCorrected: false },
      })
    }),
  )

  it(
    'edits the resource alone, even beside a manual link of the same usage',
    inRolledBackTransaction(async (transaction) => {
      const { id, projectId } = await createDetectedLink(transaction)
      await rejectLink(transaction, id)
      await linkService(transaction, {
        serviceName: 'Supabase',
        usage: 'database',
        environment: 'all',
        projects: [{ projectId, resource: '' }],
      })
      const link = transaction.orm.public.Link.where({ id })
      await link.updateFirst({ rejectedAt: null })

      await updateLink(transaction, id, { usage: 'database', resource: 'corrected' })

      expect(await link.first()).toMatchObject({
        manualUsage: null,
        manualResource: 'corrected',
        manualEnvironment: null,
      })
    }),
  )

  it.each([
    [{ usage: 'email' }, 'usage-unsupported'],
    [{ resource: 'sbp_A1b2C3d4E5f6G7h8' }, 'secret'],
    [{ usage: 'storage' }, 'link-exists'],
  ] as const)('refuses %j', (changes, refusal) =>
    inRolledBackTransaction(async (transaction) => {
      const { id, projectId } = await createDetectedLink(transaction)
      await linkService(transaction, {
        serviceName: 'Supabase',
        usage: 'storage',
        environment: 'all',
        projects: [{ projectId, resource: '' }],
      })

      const update = updateLink(transaction, id, changes)

      await expect(update).rejects.toMatchObject({ refusal })
    })(),
  )

  it(
    'gives a rejected link the usage of an active one',
    inRolledBackTransaction(async (transaction) => {
      const { id, projectId } = await createDetectedLink(transaction)
      await rejectLink(transaction, id)
      await linkService(transaction, {
        serviceName: 'Supabase',
        usage: 'storage',
        environment: 'all',
        projects: [{ projectId, resource: '' }],
      })

      await updateLink(transaction, id, { usage: 'storage' })

      expect(await transaction.orm.public.Link.where({ id }).first()).toMatchObject({
        manualUsage: 'storage',
      })
    }),
  )
})

describe('rejectLink and restoreLink', () => {
  it(
    'keeps a rejected link listed with its values, then restores it',
    inRolledBackTransaction(async (transaction) => {
      const { id } = await createDetectedLink(transaction)

      await rejectLink(transaction, id)
      const rejected = await onlyLink(transaction)
      await restoreLink(transaction, id)
      const restored = await onlyLink(transaction)

      expect(rejected).toMatchObject({ id, isRejected: true, usage: { value: 'database' } })
      expect(restored).toMatchObject({ id, isRejected: false, usage: { value: 'database' } })
    }),
  )

  it(
    'refuses to restore a link replaced in the meantime',
    inRolledBackTransaction(async (transaction) => {
      const { id, projectId } = await createDetectedLink(transaction)
      await rejectLink(transaction, id)
      await linkService(transaction, {
        serviceName: 'Supabase',
        usage: 'database',
        environment: 'all',
        projects: [{ projectId, resource: '' }],
      })

      await expect(restoreLink(transaction, id)).rejects.toMatchObject({ refusal: 'link-exists' })
    }),
  )

  it.each([rejectLink, restoreLink])('%o refuses an unknown link', (change) =>
    inRolledBackTransaction(async (transaction) => {
      await expect(change(transaction, 'unknown')).rejects.toMatchObject({ refusal: 'not-found' })
    })(),
  )
})
