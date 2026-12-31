import { projectLook } from '@src/domain/project'
import { resolveProjectService } from '@src/domain/projectService'
import { RefusalError } from '@src/domain/refusal'
import { resolveField } from '@src/domain/resolveField'
import { refuseSecrets } from '@src/domain/secrets'
import type { Service } from '@src/domain/service'
import { describeService } from '@src/domain/service'
import { serviceNameRefusal } from '@src/domain/serviceName'
import type { Usage } from '@src/domain/usage'
import type { DatabaseSession, Transaction } from './client'
import { lockServices } from './lockTable'

export type ManualServiceValues = {
  readonly name: string
  readonly usage: Usage
}

export async function findOrCreateCatalogService(transaction: Transaction, catalogKey: string) {
  const services = transaction.orm.public.Service

  return (await services.where({ catalogKey }).first()) ?? (await services.create({ catalogKey }))
}

export async function readServices(database: DatabaseSession): Promise<Service[]> {
  const services = await database.orm.public.Service.include('projects', (projects) =>
    projects
      .orderBy([(link) => link.createdAt.asc(), (link) => link.id.asc()])
      .include('project')
      .include('resource'),
  )
    .orderBy([(service) => service.createdAt.asc(), (service) => service.id.asc()])
    .all()

  return services.map((service) => ({
    id: service.id,
    ...describeService(service),
    links: service.projects.map((link) => ({
      ...resolveProjectService(link),
      project: {
        id: link.project.id,
        name: link.project.name,
        state: link.project.state,
        look: projectLook({
          kind: resolveField(link.project.detectedKind, link.project.manualKind),
          color: link.project.color,
        }),
      },
    })),
  }))
}

export async function updateService(
  database: DatabaseSession,
  id: string,
  values: ManualServiceValues,
): Promise<void> {
  const name = values.name.trim()
  refuseSecrets(name)

  await database.transaction(async (transaction) => {
    await lockServices(transaction)
    const services = await transaction.orm.public.Service.select('id', 'catalogKey', 'name').all()
    const service = services.find((candidate) => candidate.id === id)
    if (!service) throw new RefusalError('not-found')
    if (service.catalogKey !== null) throw new RefusalError('name-locked')

    const otherNames = services
      .filter((other) => other.id !== id)
      .flatMap((other) => other.name ?? [])
    const refusal = serviceNameRefusal(name, otherNames)
    if (refusal) throw new RefusalError(refusal)

    await transaction.orm.public.Service.where({ id }).updateFirst({ name, usage: values.usage })
    await transaction.orm.public.ProjectService.where({ serviceId: id }).updateAll({
      manualUsage: values.usage,
    })
  })
}
