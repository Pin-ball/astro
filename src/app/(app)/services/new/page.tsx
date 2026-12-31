import { loadProjects, loadServices } from '@src/app/loaders'
import { NewService } from '@src/components/services/NewService'
import { compareProjects, projectLook } from '@src/domain/project'
import { activeLinks } from '@src/domain/projectService'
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
    .map((project) => ({
      id: project.id,
      name: project.name,
      look: projectLook(project),
      description: project.description.value ?? '',
      links: activeLinks(project.links).map(({ service, usage }) => ({
        serviceName: service.name,
        usage: usage.value,
      })),
    }))

  return <NewService services={listKnownServices(services)} projects={linkableProjects} />
}
