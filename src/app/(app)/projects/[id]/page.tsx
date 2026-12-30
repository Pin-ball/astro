import { loadProjects, loadServices, loadSetAsideIds } from '@src/app/loaders'
import { ProjectDetail } from '@src/components/projects/ProjectDetail'
import { listKnownServices } from '@src/domain/service'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

async function findProject(params: PageProps<'/projects/[id]'>['params']) {
  const [{ id }, projects] = await Promise.all([params, loadProjects()])
  return projects.find((project) => project.id === id)
}

export async function generateMetadata({ params }: PageProps<'/projects/[id]'>): Promise<Metadata> {
  const project = await findProject(params)
  return project ? { title: project.name } : {}
}

export default async function ProjectPage({ params }: PageProps<'/projects/[id]'>) {
  const [project, services, setAsideIds] = await Promise.all([
    findProject(params),
    loadServices(),
    loadSetAsideIds(),
  ])
  if (!project) notFound()

  return (
    <ProjectDetail
      project={project}
      services={listKnownServices(services)}
      setAsideIds={setAsideIds}
    />
  )
}
