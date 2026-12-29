import 'server-only'
import { requireOwner } from '@src/access/requireOwner'
import { readProjects } from '@src/db/projects'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { readTrackedRepositories } from '@src/db/repositories'
import { readScan } from '@src/db/scans'
import { database } from '@src/db/server'
import { readServices } from '@src/db/services'
import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { listRepositoryRows } from '@src/domain/repositoryOffer'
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

export async function loadRepositoryOffer(): Promise<RepositoryOffer> {
  await requireOwner()
  const [offers, trackedRepositories] = await Promise.all([
    listOffers(connectors),
    loadTrackedRepositories(),
  ])

  return {
    rows: listRepositoryRows(offers, trackedRepositories, new Date()),
    failures: offers.flatMap(({ platform, failure }) => (failure ? [{ platform, failure }] : [])),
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
