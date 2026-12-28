import { ProjectDetail } from '@src/components/projects/ProjectDetail'
import { Button } from '@src/components/ui/Button'
import { EmptyState } from '@src/components/ui/EmptyState'
import { compareProjects } from '@src/domain/project'
import { listKnownServices } from '@src/domain/service'
import { PATHS } from '@src/paths'
import { getTranslations } from 'next-intl/server'
import { loadProjects, loadServices } from '../loaders'

export default async function ProjectsPage() {
  const [projects, services] = await Promise.all([loadProjects(), loadServices()])
  const [firstProject] = projects.toSorted(compareProjects)
  if (firstProject) {
    return (
      <ProjectDetail
        key={firstProject.id}
        project={firstProject}
        services={listKnownServices(services)}
      />
    )
  }

  const t = await getTranslations('Projects')

  return (
    <EmptyState
      title={t('emptyTitle')}
      description={t('emptyDescription')}
      action={
        <Button href={PATHS.projects.new} variant="primary">
          {t('add')}
        </Button>
      }
    />
  )
}
