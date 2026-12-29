import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import { loadDatabaseStatus, loadRepositoryOffer, loadTrackedRepositories } from '@src/app/loaders'
import { TrackedRepositories } from '@src/components/settings/TrackedRepositories'
import { PATHS } from '@src/paths'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Settings')
  return { title: t('repositories') }
}

export default async function RepositoriesPage() {
  await requireOwner()

  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const trackedRepositories = await loadTrackedRepositories()
  if (trackedRepositories.length === 0) redirect(PATHS.welcome)

  return <TrackedRepositories {...(await loadRepositoryOffer())} />
}
