import type { Transaction } from '@src/db/client'
import { linkService } from '@src/db/projectServices'
import type { ManualServiceValues } from '@src/db/services'
import { readServices, updateService } from '@src/db/services'
import type { Refusal } from '@src/domain/refusal'
import type { Usage } from '@src/domain/usage'
import { describe, expect, it } from 'vitest'
import { createNamedProject } from './createNamedProject'
import { inRolledBackTransaction } from './inRolledBackTransaction'

async function linkNewProject(
  transaction: Transaction,
  projectName: string,
  serviceName: string,
  usage: Usage,
): Promise<void> {
  const projectId = await createNamedProject(transaction, projectName)
  await linkService(transaction, {
    serviceName,
    usage,
    environment: 'all',
    projects: [{ projectId, resource: '' }],
  })
}

async function serviceId(transaction: Transaction, name: string): Promise<string> {
  const services = await readServices(transaction)

  return services.find((service) => service.name === name)?.id ?? ''
}

describe('updateService', () => {
  it(
    'renames a manual service and moves its links to the new usage',
    inRolledBackTransaction(async (transaction) => {
      await linkNewProject(transaction, 'astro', 'Plausible', 'other')
      await linkNewProject(transaction, 'playhub', 'Plausible', 'other')
      await linkNewProject(transaction, 'automation', 'Brevo', 'email')

      const id = await serviceId(transaction, 'Plausible')
      await updateService(transaction, id, { name: 'Umami', usage: 'analytics' })

      const services = await readServices(transaction)
      expect(services.find((service) => service.id === id)).toMatchObject({
        name: 'Umami',
        usages: ['analytics'],
        links: [{ usage: { value: 'analytics' } }, { usage: { value: 'analytics' } }],
      })
      expect(services.find((service) => service.name === 'Brevo')?.links).toMatchObject([
        { usage: { value: 'email' } },
      ])
    }),
  )

  it(
    'changes the usage of a service that keeps its name',
    inRolledBackTransaction(async (transaction) => {
      await linkNewProject(transaction, 'astro', 'Plausible', 'other')

      const id = await serviceId(transaction, 'Plausible')
      await updateService(transaction, id, { name: 'Plausible', usage: 'analytics' })

      expect(await readServices(transaction)).toMatchObject([
        { name: 'Plausible', usages: ['analytics'] },
      ])
    }),
  )

  it.each<[string, ManualServiceValues, Refusal]>([
    ['Plausible', { name: 'Brevo', usage: 'email' }, 'name-taken'],
    ['Plausible', { name: 'umami', usage: 'analytics' }, 'name-taken'],
    ['Plausible', { name: 'napi_A1b2C3d4E5f6G7h8', usage: 'analytics' }, 'secret'],
    ['Brevo', { name: 'Mailer', usage: 'email' }, 'name-locked'],
    ['Unknown', { name: 'Mailer', usage: 'email' }, 'not-found'],
  ])('refuses to turn %s into %j', (name, values, refusal) =>
    inRolledBackTransaction(async (transaction) => {
      await linkNewProject(transaction, 'astro', 'Plausible', 'analytics')
      await linkNewProject(transaction, 'playhub', 'Umami', 'analytics')
      await linkNewProject(transaction, 'automation', 'Brevo', 'email')

      const update = updateService(transaction, await serviceId(transaction, name), values)

      await expect(update).rejects.toMatchObject({ refusal })
    })(),
  )
})

describe('services table', () => {
  it.each<{ catalogKey?: string; name?: string; usage?: Usage }>([
    { catalogKey: 'brevo', name: 'Mailer', usage: 'email' },
    { catalogKey: 'brevo', usage: 'email' },
    { name: 'Mailer' },
    {},
  ])('refuses the mixed origin %j', (values) =>
    inRolledBackTransaction(async (transaction) => {
      const creation = transaction.orm.public.Service.create(values)

      await expect(creation).rejects.toMatchObject({ sqlState: '23514' })
    })(),
  )
})
