import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import { loadActions, loadDatabaseStatus } from '@src/app/loaders'
import { ToDoPane } from '@src/components/attention/ToDoPane'
import { SplitView } from '@src/components/layout/SplitView'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ToDo')
  return { title: t('title') }
}

export default async function ToDoLayout({ children }: LayoutProps<'/to-do'>) {
  await requireOwner()

  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, actions] = await Promise.all([getTranslations('ToDo'), loadActions()])

  return (
    <SplitView title={t('title')} list={<ToDoPane {...actions} />}>
      {children}
    </SplitView>
  )
}
