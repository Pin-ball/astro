import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import { loadDatabaseStatus, loadProjects } from '@src/app/loaders'
import { TITLE_TEMPLATE } from '@src/app/titleTemplate'
import { SplitView } from '@src/components/layout/SplitView'
import { ProjectList } from '@src/components/projects/ProjectList'
import { summarizeProject } from '@src/domain/project'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Projects')
  return { title: { default: t('title'), template: TITLE_TEMPLATE } }
}

export default async function ProjectsLayout({ children }: LayoutProps<'/projects'>) {
  await requireOwner()

  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, projects] = await Promise.all([getTranslations('Projects'), loadProjects()])

  return (
    <SplitView title={t('title')} list={<ProjectList projects={projects.map(summarizeProject)} />}>
      {children}
    </SplitView>
  )
}
