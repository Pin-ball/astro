import 'server-only'
import { requireOwner } from '@src/access/requireOwner'
import { readProjects } from '@src/db/projects'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { readTrackedRepositories } from '@src/db/repositories'
import { readScan } from '@src/db/scans'
import { database } from '@src/db/server'
import { readServices } from '@src/db/services'
import { readSetAsides } from '@src/db/setAsides'
import { readTokenExpiries } from '@src/db/tokens'
import { listActions } from '@src/domain/attention'
import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { listPlatformFailures, listRepositoryRows } from '@src/domain/repositoryOffer'
import type { SortedActions } from '@src/domain/setAside'
import { sortOutActions } from '@src/domain/setAside'
import { listOffers } from '@src/scan/listOffers'
import { connectors } from '@src/scan/server'
import { cache } from 'react'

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

export const loadLatestScan = cache(async () => {
  const { state } = await loadDatabaseStatus()
  return database && state === 'ready' ? readScan(database) : undefined
})

export const loadActions = cache(async (): Promise<SortedActions> => {
  const { state } = await loadDatabaseStatus()
  if (!database || state !== 'ready') return { pending: [], setAside: [] }

  const [projects, tokens, setAsides] = await Promise.all([
    loadProjects(),
    readTokenExpiries(database, connectors),
    readSetAsides(database),
  ])
  const now = new Date()

  return sortOutActions(listActions(projects, tokens, now), setAsides, now)
})

export async function loadSetAsideIds(): Promise<string[]> {
  const { setAside } = await loadActions()
  return setAside.map(({ action }) => action.id)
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

export async function needsWelcome(): Promise<boolean> {
  const { state } = await loadDatabaseStatus()
  if (state !== 'ready') return false

  const [projects, trackedRepositories] = await Promise.all([
    loadProjects(),
    loadTrackedRepositories(),
  ])

  return projects.length === 0 && trackedRepositories.length === 0
}
