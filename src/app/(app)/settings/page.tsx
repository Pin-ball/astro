import { loadTrackedRepositories } from '@src/app/loaders'
import { Suspense } from 'react'
import AppearancePage from './appearance/page'
import Loading from './repositories/loading'
import RepositoriesPage from './repositories/page'

export default async function SettingsPage() {
  const trackedRepositories = await loadTrackedRepositories()
  if (trackedRepositories.length === 0) return <AppearancePage />

  return (
    <Suspense fallback={<Loading />}>
      <RepositoriesPage />
    </Suspense>
  )
}
