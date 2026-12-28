import { requireOwner } from '@src/access/requireOwner'
import { SplitView } from '@src/components/layout/SplitView'
import { ProjectList } from '@src/components/projects/ProjectList'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { database } from '@src/db/server'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { TITLE_TEMPLATE } from '../../titleTemplate'
import { DatabaseUnavailable } from '../DatabaseUnavailable'
import { loadProjects } from '../loaders'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Projects')
  return { title: { default: t('title'), template: TITLE_TEMPLATE } }
}

export default async function ProjectsLayout({ children }: LayoutProps<'/projects'>) {
  await requireOwner()

  const status = await readDatabaseStatus(database)
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, projects] = await Promise.all([getTranslations('Projects'), loadProjects()])

  return (
    <SplitView title={t('title')} list={<ProjectList projects={projects} />}>
      {children}
    </SplitView>
  )
}
