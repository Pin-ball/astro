import type { Link, LinkEnvironment } from '@src/domain/link'
import { hasSameUse, resolveLink } from '@src/domain/link'
import { RefusalError } from '@src/domain/refusal'
import { manualText, manualValue, newManualText, resolveField } from '@src/domain/resolveField'
import { refuseSecrets } from '@src/domain/secrets'
import type { ServiceOrigin } from '@src/domain/service'
import { describeService } from '@src/domain/service'
import { findCatalogKey } from '@src/domain/serviceName'
import type { Usage } from '@src/domain/usage'
import { isSameText } from '@src/lib/isSameText'
import type { DatabaseSession, Transaction } from './client'
import { lockServices } from './lockTable'
import { findOrCreateCatalogService } from './services'

export type NewLinks = {
  readonly serviceName: string
  readonly usage: Usage
  readonly environment: LinkEnvironment
  readonly projects: readonly { readonly projectId: string; readonly resource: string }[]
}

export type LinkChanges = {
  readonly usage?: Usage
  readonly resource?: string
  readonly environment?: LinkEnvironment
}

type LinkTarget = Pick<Link, 'usage' | 'resource'> & {
  readonly projectId: string
  readonly serviceId: string
}

function refuseUnsupportedUsage(service: ServiceOrigin, usage: Usage): void {
  if (!describeService(service).usages.includes(usage)) throw new RefusalError('usage-unsupported')
}

async function findOrCreateService(transaction: Transaction, name: string, usage: Usage) {
  const catalogKey = findCatalogKey(name)
  if (catalogKey !== undefined) return findOrCreateCatalogService(transaction, catalogKey)

  const services = transaction.orm.public.Service
  const manualServices = await services.where({ catalogKey: null }).all()
  const existingService = manualServices.find((service) => isSameText(service.name ?? '', name))

  return existingService ?? (await services.create({ name, usage }))
}

async function lockProject(transaction: Transaction, id: string): Promise<void> {
  const project = await transaction.orm.public.Project.where({ id }).forNoKeyUpdate().first()
  if (!project) throw new RefusalError('not-found')
}

async function refuseDuplicate(
  transaction: Transaction,
  target: LinkTarget,
  field?: string,
): Promise<void> {
  const activeLinks = await transaction.orm.public.Link.where({
    projectId: target.projectId,
    serviceId: target.serviceId,
    rejectedAt: null,
  }).all()

  const isDuplicate = activeLinks.some((link) => hasSameUse(resolveLink(link), target))
  if (isDuplicate) throw new RefusalError('link-exists', field)
}

async function findLinkInLockedProject(transaction: Transaction, id: string) {
  const target = await transaction.orm.public.Link.where({ id }).select('projectId').first()
  if (!target) throw new RefusalError('not-found')

  await lockProject(transaction, target.projectId)

  const link = await transaction.orm.public.Link.where({ id }).include('service').first()
  if (!link) throw new RefusalError('not-found')

  return link
}

export async function linkService(database: DatabaseSession, values: NewLinks): Promise<string> {
  const serviceName = values.serviceName.trim()
  if (!serviceName) throw new RefusalError('name-missing')
  if (values.projects.length === 0) throw new RefusalError('project-missing')
  refuseSecrets(serviceName, ...values.projects.map((project) => project.resource))

  return database.transaction(async (transaction) => {
    await lockServices(transaction)
    const service = await findOrCreateService(transaction, serviceName, values.usage)
    refuseUnsupportedUsage(service, values.usage)

    for (const [index, { projectId, resource }] of values.projects.entries()) {
      const manualResource = newManualText(resource)
      await lockProject(transaction, projectId)
      await refuseDuplicate(
        transaction,
        {
          projectId,
          serviceId: service.id,
          usage: resolveField(null, values.usage),
          resource: resolveField(null, manualResource),
        },
        `projects.${index}.resource`,
      )

      await transaction.orm.public.Link.create({
        projectId,
        serviceId: service.id,
        manualUsage: values.usage,
        manualResource,
        manualEnvironment: values.environment,
      })
    }

    return service.id
  })
}

export async function updateLink(
  database: DatabaseSession,
  id: string,
  changes: LinkChanges,
): Promise<void> {
  if (changes.resource !== undefined) refuseSecrets(changes.resource)

  await database.transaction(async (transaction) => {
    await lockServices(transaction)
    const link = await findLinkInLockedProject(transaction, id)
    const corrections = {
      manualUsage: manualValue(
        { detected: link.detectedUsage, manual: link.manualUsage },
        changes.usage,
      ),
      manualResource: manualText(
        { detected: link.detectedResource, manual: link.manualResource },
        changes.resource,
      ),
      manualEnvironment: manualValue(
        { detected: link.detectedEnvironment, manual: link.manualEnvironment },
        changes.environment,
      ),
    }
    const current = resolveLink(link)
    const next = resolveLink({ ...link, ...corrections })

    if (next.usage.value !== null && next.usage.value !== current.usage.value) {
      refuseUnsupportedUsage(link.service, next.usage.value)
    }
    if (!(current.isRejected || hasSameUse(current, next))) {
      await refuseDuplicate(transaction, { ...link, ...next })
    }

    await transaction.orm.public.Link.where({ id }).updateFirst(corrections)
  })
}

export async function recordRejection(database: DatabaseSession, id: string): Promise<void> {
  const link = await database.orm.public.Link.where({ id }).updateFirst({ rejectedAt: new Date() })
  if (!link) throw new RefusalError('not-found')
}

export async function clearRejection(database: DatabaseSession, id: string): Promise<void> {
  await database.transaction(async (transaction) => {
    const link = await findLinkInLockedProject(transaction, id)
    if (link.rejectedAt === null) return

    await refuseDuplicate(transaction, { ...link, ...resolveLink(link) })
    await transaction.orm.public.Link.where({ id }).updateFirst({ rejectedAt: null })
  })
}
