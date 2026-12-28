import 'server-only'
import { requireOwner } from '@src/access/requireOwner'
import { readProjects } from '@src/db/projects'
import { database } from '@src/db/server'
import { readServices } from '@src/db/services'
import { cache } from 'react'

export const loadProjects = cache(async () => {
  await requireOwner()
  return database ? readProjects(database) : []
})

export const loadServices = cache(async () => {
  await requireOwner()
  return database ? readServices(database) : []
})
