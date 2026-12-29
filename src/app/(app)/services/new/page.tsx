import { loadProjects, loadServices } from '@src/app/loaders'
import { NewService } from '@src/components/services/NewService'
import { activeLinks } from '@src/domain/link'
import { compareProjects } from '@src/domain/project'
import { listKnownServices } from '@src/domain/service'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Services')
  return { title: t('add') }
}

export default async function NewServicePage() {
  const [projects, services] = await Promise.all([loadProjects(), loadServices()])
  const linkableProjects = projects
    .filter((project) => project.state !== 'archived')
    .toSorted(compareProjects)
    .map(({ id, name, description, links }) => ({
      id,
      name,
      description: description.value ?? '',
      links: activeLinks(links).map(({ service, usage }) => ({
        serviceName: service.name,
        usage: usage.value,
      })),
    }))

  return <NewService services={listKnownServices(services)} projects={linkableProjects} />
}
