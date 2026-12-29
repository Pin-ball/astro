import { requireOwner } from '@src/access/requireOwner'
import { DatabaseUnavailable } from '@src/app/DatabaseUnavailable'
import {
  loadDatabaseStatus,
  loadLatestScan,
  loadProjects,
  loadRepositoryOffer,
  loadTrackedRepositories,
} from '@src/app/loaders'
import { FirstScan } from '@src/components/welcome/FirstScan'
import { RepositoryChoice } from '@src/components/welcome/RepositoryChoice'
import { countOpenQuestions, countUsedServices } from '@src/domain/project'
import { PATHS } from '@src/paths'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Welcome')
  return { title: t('metaTitle') }
}

export default async function WelcomePage() {
  await requireOwner()

  const status = await loadDatabaseStatus()
  if (status.state !== 'ready') return <DatabaseUnavailable status={status} />

  const [trackedRepositories, projects, scan] = await Promise.all([
    loadTrackedRepositories(),
    loadProjects(),
    loadLatestScan(),
  ])
  if (trackedRepositories.length === 0) {
    return (
      <RepositoryChoice offer={await loadRepositoryOffer()} hasProjects={projects.length > 0} />
    )
  }

  if (scan && !scan.isFirst) redirect(PATHS.home)

  const isFinished = scan !== undefined && scan.finishedAt !== null
  const scannedProjects = projects.filter(({ repositories }) => repositories.length > 0)
  const findings = isFinished
    ? {
        projects: scannedProjects.length,
        services: countUsedServices(scannedProjects),
        questions: countOpenQuestions(scannedProjects),
      }
    : null

  return <FirstScan repositories={trackedRepositories} findings={findings} />
}
