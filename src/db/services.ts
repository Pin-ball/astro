import { resolveLink } from '@src/domain/link'
import { RefusalError } from '@src/domain/refusal'
import { refuseSecrets } from '@src/domain/secrets'
import { describeService } from '@src/domain/service'
import { serviceNameRefusal } from '@src/domain/serviceName'
import type { Usage } from '@src/domain/usage'
import type { DatabaseSession } from './client'
import { lockServices } from './lockTable'

export type ManualServiceValues = {
  readonly name: string
  readonly usage: Usage
}

export type Service = Awaited<ReturnType<typeof readServices>>[number]

export async function readServices(database: DatabaseSession) {
  const services = await database.orm.public.Service.include('links', (links) =>
    links
      .orderBy([(link) => link.createdAt.asc(), (link) => link.id.asc()])
      .include('project', (project) => project.select('id', 'name', 'state')),
  )
    .orderBy([(service) => service.createdAt.asc(), (service) => service.id.asc()])
    .all()

  return services.map((service) => ({
    id: service.id,
    ...describeService(service),
    links: service.links.map((link) => ({ ...resolveLink(link), project: link.project })),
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
    await transaction.orm.public.Link.where({ serviceId: id }).updateAll({
      manualUsage: values.usage,
    })
  })
}
