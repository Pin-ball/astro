import type { LinkEnvironment } from '@src/domain/link'
import { resolveLink } from '@src/domain/link'
import { RefusalError } from '@src/domain/refusal'
import { manualText, manualValue, newManualText } from '@src/domain/resolveField'
import { refuseSecrets } from '@src/domain/secrets'
import type { ServiceOrigin } from '@src/domain/service'
import { describeService } from '@src/domain/service'
import { findCatalogKey, normalizeServiceName } from '@src/domain/serviceName'
import type { Usage } from '@src/domain/usage'
import type { DatabaseSession, Transaction } from './client'
import { lockServices } from './lockTable'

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

type LinkTarget = {
  readonly projectId: string
  readonly serviceId: string
  readonly usage: Usage | null
}

function refuseUnsupportedUsage(service: ServiceOrigin, usage: Usage): void {
  if (!describeService(service).usages.includes(usage)) throw new RefusalError('usage-unsupported')
}

async function findOrCreateService(transaction: Transaction, name: string, usage: Usage) {
  const services = transaction.orm.public.Service
  const catalogKey = findCatalogKey(name)
  if (catalogKey !== undefined) {
    return (await services.where({ catalogKey }).first()) ?? (await services.create({ catalogKey }))
  }

  const manualServices = await services.where({ catalogKey: null }).all()
  const normalizedName = normalizeServiceName(name)
  const existingService = manualServices.find(
    (service) => normalizeServiceName(service.name ?? '') === normalizedName,
  )

  return existingService ?? (await services.create({ name, usage }))
}

async function lockProject(transaction: Transaction, id: string): Promise<void> {
  const project = await transaction.orm.public.Project.where({ id }).forNoKeyUpdate().first()
  if (!project) throw new RefusalError('not-found')
}

async function refuseDuplicate(
  transaction: Transaction,
  { projectId, serviceId, usage }: LinkTarget,
): Promise<void> {
  const activeLinks = await transaction.orm.public.Link.where({
    projectId,
    serviceId,
    rejectedAt: null,
  }).all()

  const isDuplicate = activeLinks.some((link) => resolveLink(link).usage.value === usage)
  if (isDuplicate) throw new RefusalError('link-exists')
}

async function findLinkInLockedProject(transaction: Transaction, id: string) {
  const target = await transaction.orm.public.Link.where({ id }).select('projectId').first()
  if (!target) throw new RefusalError('not-found')

  await lockProject(transaction, target.projectId)

  const link = await transaction.orm.public.Link.where({ id }).include('service').first()
  if (!link) throw new RefusalError('not-found')

  return link
}

export async function linkService(database: DatabaseSession, values: NewLinks): Promise<void> {
  const serviceName = values.serviceName.trim()
  if (!serviceName) throw new RefusalError('name-missing')
  if (values.projects.length === 0) throw new RefusalError('project-missing')
  refuseSecrets(serviceName, ...values.projects.map((project) => project.resource))

  await database.transaction(async (transaction) => {
    await lockServices(transaction)
    const service = await findOrCreateService(transaction, serviceName, values.usage)
    refuseUnsupportedUsage(service, values.usage)

    for (const { projectId, resource } of values.projects) {
      await lockProject(transaction, projectId)
      await refuseDuplicate(transaction, {
        projectId,
        serviceId: service.id,
        usage: values.usage,
      })

      await transaction.orm.public.Link.create({
        projectId,
        serviceId: service.id,
        manualUsage: values.usage,
        manualResource: newManualText(resource),
        manualEnvironment: values.environment,
      })
    }
  })
}

export async function updateLink(
  database: DatabaseSession,
  id: string,
  changes: LinkChanges,
): Promise<void> {
  if (changes.resource !== undefined) refuseSecrets(changes.resource)

  await database.transaction(async (transaction) => {
    const link = await findLinkInLockedProject(transaction, id)
    const { usage } = changes
    if (usage !== undefined && usage !== resolveLink(link).usage.value) {
      refuseUnsupportedUsage(link.service, usage)
      if (link.rejectedAt === null) await refuseDuplicate(transaction, { ...link, usage })
    }

    await transaction.orm.public.Link.where({ id }).updateFirst({
      manualUsage: manualValue({ detected: link.detectedUsage, manual: link.manualUsage }, usage),
      manualResource: manualText(
        { detected: link.detectedResource, manual: link.manualResource },
        changes.resource,
      ),
      manualEnvironment: manualValue(
        { detected: link.detectedEnvironment, manual: link.manualEnvironment },
        changes.environment,
      ),
    })
  })
}

export async function rejectLink(database: DatabaseSession, id: string): Promise<void> {
  const link = await database.orm.public.Link.where({ id }).updateFirst({ rejectedAt: new Date() })
  if (!link) throw new RefusalError('not-found')
}

export async function restoreLink(database: DatabaseSession, id: string): Promise<void> {
  await database.transaction(async (transaction) => {
    const link = await findLinkInLockedProject(transaction, id)
    if (link.rejectedAt === null) return

    await refuseDuplicate(transaction, { ...link, usage: resolveLink(link).usage.value })
    await transaction.orm.public.Link.where({ id }).updateFirst({ rejectedAt: null })
  })
}
