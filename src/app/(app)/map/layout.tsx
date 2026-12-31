import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import { loadActions, loadDatabaseStatus, loadProjects } from '@src/app/loaders'
import { TITLE_TEMPLATE } from '@src/app/titleTemplate'
import { MapSkeleton } from '@src/components/map/MapSkeleton'
import { MapView } from '@src/components/map/MapView'
import { EmptyState } from '@src/components/ui/EmptyState'
import { buildGraph } from '@src/domain/graph/buildGraph'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { Suspense } from 'react'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Map')
  return { title: { default: t('title'), template: TITLE_TEMPLATE } }
}

async function LoadedMap({ children }: { children: ReactNode }) {
  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [t, projects, { pending }] = await Promise.all([
    getTranslations('Map'),
    loadProjects(),
    loadActions(),
  ])
  const graph = buildGraph(projects, pending)
  if (graph.projects.length === 0) {
    return <EmptyState title={t('empty')} description={t('emptyDescription')} />
  }

  return <MapView graph={graph}>{children}</MapView>
}

export default async function MapLayout({ children }: LayoutProps<'/map'>) {
  await requireOwner()

  return (
    <Suspense fallback={<MapSkeleton />}>
      <LoadedMap>{children}</LoadedMap>
    </Suspense>
  )
}
