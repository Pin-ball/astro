import 'server-only'
import { requireOwner } from '@src/access/requireOwner'
import { readActionDecisions } from '@src/db/actionDecisions'
import { readDisabledPlatforms, readTokenExpiries } from '@src/db/connectors'
import { readProjects } from '@src/db/projects'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { readTrackedRepositories } from '@src/db/repositories'
import { readScan, readScanWindow } from '@src/db/scans'
import { database } from '@src/db/server'
import { readServices } from '@src/db/services'
import type { SortedActions } from '@src/domain/actionDecision'
import { sortOutActions } from '@src/domain/actionDecision'
import { summarizeByProject } from '@src/domain/actionSummary'
import { listActions } from '@src/domain/attention'
import type { Connection } from '@src/domain/connection'
import { listConnections } from '@src/domain/connection'
import type { ActionNews } from '@src/domain/news'
import { listNews, summarizeNews } from '@src/domain/news'
import type { ProjectSummary } from '@src/domain/project'
import { summarizeProject } from '@src/domain/project'
import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { listPlatformFailures, listRepositoryRows } from '@src/domain/repositoryOffer'
import type { Scan } from '@src/domain/scan'
import type { ServiceSummary } from '@src/domain/service'
import { listUsedServices, summarizeService } from '@src/domain/service'
import { listOffers } from '@src/scan/listOffers'
import { connectors } from '@src/scan/server'
import { cache } from 'react'

type LoadedActions = SortedActions & {
  readonly news: ReadonlyMap<string, ActionNews>
}

type SearchContent = {
  readonly projects: readonly ProjectSummary[]
  readonly services: readonly ServiceSummary[]
}

export const loadDatabaseStatus = cache(async () => {
  await requireOwner()
  return readDatabaseStatus(database)
})

export const loadProjects = cache(async () => {
  await requireOwner()
  return database ? readProjects(database) : []
})

export const loadServices = cache(async () => {
  await requireOwner()
  return database ? readServices(database) : []
})

export const loadTrackedRepositories = cache(async () => {
  const { state } = await loadDatabaseStatus()
  return database && state === 'ready' ? readTrackedRepositories(database) : []
})

const loadDisabledPlatforms = cache(async (): Promise<ReadonlySet<string>> => {
  const { state } = await loadDatabaseStatus()
  return database && state === 'ready' ? readDisabledPlatforms(database) : new Set()
})

export const loadLatestScan = cache(async (): Promise<Scan | undefined> => {
  const { state } = await loadDatabaseStatus()
  if (!database || state !== 'ready') return undefined

  const [scan, { news }] = await Promise.all([readScan(database), loadActions()])

  return scan && { ...scan, news: summarizeNews(news) }
})

export const loadActions = cache(async (): Promise<LoadedActions> => {
  const { state } = await loadDatabaseStatus()
  if (!database || state !== 'ready') {
    return { pending: [], decided: [], foundAgainIds: [], news: new Map() }
  }

  const [projects, tokens, decisions, scan] = await Promise.all([
    loadProjects(),
    readTokenExpiries(database, connectors),
    readActionDecisions(database),
    readScanWindow(database),
  ])
  const now = new Date()

  const actions = sortOutActions(listActions(projects, tokens, now), decisions, now)

  return { ...actions, news: listNews(actions.pending, scan) }
})

export async function loadProjectSummaries(): Promise<ProjectSummary[]> {
  const [projects, { pending }] = await Promise.all([loadProjects(), loadActions()])
  const summaries = summarizeByProject(pending)

  return projects.map((project) => summarizeProject(project, summaries.get(project.id) ?? null))
}

export async function loadSearchContent(): Promise<SearchContent> {
  const { state } = await loadDatabaseStatus()
  if (state !== 'ready') return { projects: [], services: [] }

  const [projects, services] = await Promise.all([loadProjectSummaries(), loadServices()])

  return {
    projects,
    services: listUsedServices(services).map(summarizeService),
  }
}

export async function loadDecidedIds(): Promise<string[]> {
  const { decided } = await loadActions()
  return decided.map(({ action }) => action.id)
}

export async function loadRepositoryOffer(): Promise<RepositoryOffer> {
  await requireOwner()
  const [offers, trackedRepositories] = await Promise.all([
    listOffers(connectors),
    loadTrackedRepositories(),
  ])

  return {
    rows: listRepositoryRows(offers, trackedRepositories, new Date()),
    failures: listPlatformFailures(offers, trackedRepositories),
    hasToken: offers.length > 0,
  }
}

export async function countActiveConnectors(): Promise<number> {
  const disabled = await loadDisabledPlatforms()

  return connectors.filter(({ catalogKey }) => !disabled.has(catalogKey)).length
}

export async function loadConnections(): Promise<Connection[]> {
  const { state } = await loadDatabaseStatus()
  const [services, disabled] = await Promise.all([
    state === 'ready' ? loadServices() : [],
    loadDisabledPlatforms(),
  ])
  const configured = new Set(connectors.map(({ catalogKey }) => catalogKey))

  return listConnections(services, { configured, disabled })
}

export async function needsWelcome(): Promise<boolean> {
  const { state } = await loadDatabaseStatus()
  if (state !== 'ready') return false

  const [projects, trackedRepositories] = await Promise.all([
    loadProjects(),
    loadTrackedRepositories(),
  ])

  return projects.length === 0 && trackedRepositories.length === 0
}
