import { isProjectSource } from '@src/domain/project'
import type { ProjectService, ServiceEnvironment } from '@src/domain/projectService'
import { hasSameUse, resolveProjectService } from '@src/domain/projectService'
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
  readonly environment: ServiceEnvironment
  readonly projects: readonly { readonly projectId: string; readonly resource: string }[]
}

export type LinkChanges = {
  readonly usage?: Usage
  readonly resource?: string
  readonly environment?: ServiceEnvironment
}

type LinkTarget = Pick<ProjectService, 'usage' | 'resource'> & {
  readonly projectId: string
  readonly serviceId: string
}

type ManualLink = Pick<LinkTarget, 'projectId' | 'serviceId'> &
  Pick<NewLinks, 'usage' | 'environment'> & { readonly resource: string }

function refuseUnsupportedUsage(service: ServiceOrigin, usage: Usage): void {
  if (!describeService(service).usages.includes(usage)) throw new RefusalError('usage-unsupported')
}

async function findManualService(transaction: Transaction, name: string) {
  const services = transaction.orm.public.Service
  const manualServices = await services.where({ catalogKey: null }).all()

  return manualServices.find((service) => isSameText(service.name ?? '', name))
}

export async function findOrCreateService(transaction: Transaction, name: string, usage: Usage) {
  const catalogKey = findCatalogKey(name)
  const service =
    catalogKey === undefined
      ? ((await findManualService(transaction, name)) ??
        (await transaction.orm.public.Service.create({ name, usage })))
      : await findOrCreateCatalogService(transaction, catalogKey)
  refuseUnsupportedUsage(service, usage)

  return service
}

export async function lockProject(transaction: Transaction, id: string): Promise<void> {
  const project = await transaction.orm.public.Project.where({ id }).forNoKeyUpdate().first()
  if (!project) throw new RefusalError('not-found')
}

function readActiveLinks(
  transaction: Transaction,
  { projectId, serviceId }: Pick<LinkTarget, 'projectId' | 'serviceId'>,
) {
  return transaction.orm.public.ProjectService.where({ projectId, serviceId, rejectedAt: null })
    .include('resource')
    .orderBy((link) => link.createdAt.asc())
    .all()
}

async function refuseDuplicate(
  transaction: Transaction,
  target: LinkTarget,
  field?: string,
): Promise<void> {
  const activeLinks = await readActiveLinks(transaction, target)
  const isDuplicate = activeLinks.some((link) => hasSameUse(resolveProjectService(link), target))
  if (isDuplicate) throw new RefusalError('link-exists', field)
}

async function createManualLink(
  transaction: Transaction,
  { projectId, serviceId, usage, resource, environment }: ManualLink,
): Promise<string> {
  const { id } = await transaction.orm.public.ProjectService.create({
    projectId,
    serviceId,
    manualUsage: usage,
    manualResource: newManualText(resource),
    manualEnvironment: environment,
  })

  return id
}

export async function findOrCreateLink(
  transaction: Transaction,
  values: ManualLink,
): Promise<string> {
  const usage = resolveField(null, values.usage)
  const resource = resolveField(null, newManualText(values.resource))
  const activeLinks = await readActiveLinks(transaction, values)
  const existingLink = activeLinks.find((row) => {
    const link = resolveProjectService(row)

    return resource.value === null
      ? link.usage.value === usage.value
      : hasSameUse(link, { usage, resource })
  })
  if (!existingLink) return createManualLink(transaction, values)

  const { id } = existingLink
  if (
    resolveProjectService(existingLink).environment.value === null &&
    values.environment !== 'all'
  ) {
    await transaction.orm.public.ProjectService.where({ id }).updateFirst({
      manualEnvironment: values.environment,
    })
  }

  return id
}

async function findLinkInLockedProject(transaction: Transaction, id: string) {
  const target = await transaction.orm.public.ProjectService.where({ id })
    .select('projectId')
    .first()
  if (!target) throw new RefusalError('not-found')

  await lockProject(transaction, target.projectId)

  const link = await transaction.orm.public.ProjectService.where({ id })
    .include('service')
    .include('resource')
    .include('evidence', (evidence) => evidence.select('kind'))
    .first()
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

    for (const [index, { projectId, resource }] of values.projects.entries()) {
      await lockProject(transaction, projectId)
      await refuseDuplicate(
        transaction,
        {
          projectId,
          serviceId: service.id,
          usage: resolveField(null, values.usage),
          resource: resolveField(null, newManualText(resource)),
        },
        `projects.${index}.resource`,
      )

      await createManualLink(transaction, {
        projectId,
        serviceId: service.id,
        usage: values.usage,
        resource,
        environment: values.environment,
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
    const current = resolveProjectService(link)
    const corrections = {
      manualUsage: manualValue(
        { detected: link.detectedUsage, manual: link.manualUsage },
        changes.usage,
      ),
      manualResource: manualText(
        { detected: current.resource.detected, manual: link.manualResource },
        changes.resource,
      ),
      manualEnvironment: manualValue(
        { detected: link.detectedEnvironment, manual: link.manualEnvironment },
        changes.environment,
      ),
    }
    const next = resolveProjectService({ ...link, ...corrections })

    const isUsageChanged = next.usage.value !== current.usage.value
    if (isProjectSource(link) && isUsageChanged && next.usage.value !== 'repository') {
      throw new RefusalError('source-locked')
    }

    if (next.usage.value !== null && isUsageChanged) {
      refuseUnsupportedUsage(link.service, next.usage.value)
    }
    if (!(current.isRejected || hasSameUse(current, next))) {
      await refuseDuplicate(transaction, { ...link, ...next })
    }

    await transaction.orm.public.ProjectService.where({ id }).updateFirst(corrections)
  })
}

export async function recordRejection(database: DatabaseSession, id: string): Promise<void> {
  await database.transaction(async (transaction) => {
    const link = await findLinkInLockedProject(transaction, id)
    if (isProjectSource(link)) throw new RefusalError('source-locked')

    await transaction.orm.public.ProjectService.where({ id }).updateFirst({
      rejectedAt: new Date(),
    })
  })
}

export async function clearRejection(database: DatabaseSession, id: string): Promise<void> {
  await database.transaction(async (transaction) => {
    const link = await findLinkInLockedProject(transaction, id)
    if (link.rejectedAt === null) return

    await refuseDuplicate(transaction, { ...link, ...resolveProjectService(link) })
    await transaction.orm.public.ProjectService.where({ id }).updateFirst({ rejectedAt: null })
  })
}
