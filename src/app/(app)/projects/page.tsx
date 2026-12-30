import { loadProjects, loadServices, loadSetAsideIds, needsWelcome } from '@src/app/loaders'
import { ProjectDetail } from '@src/components/projects/ProjectDetail'
import { compareNames } from '@src/domain/compareNames'
import { listKnownServices } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { redirect } from 'next/navigation'

export default async function ProjectsPage() {
  const [projects, services, setAsideIds] = await Promise.all([
    loadProjects(),
    loadServices(),
    loadSetAsideIds(),
  ])
  const [firstProject] = projects.toSorted(compareNames)
  if (firstProject) {
    return (
      <ProjectDetail
        key={firstProject.id}
        project={firstProject}
        services={listKnownServices(services)}
        setAsideIds={setAsideIds}
      />
    )
  }

  if (await needsWelcome()) redirect(PATHS.welcome)

  return null
}
