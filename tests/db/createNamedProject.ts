import type { DatabaseSession } from '@src/db/client'
import { createProject } from '@src/db/projects'

export function createNamedProject(database: DatabaseSession, name: string): Promise<string> {
  return createProject(database, { name, description: '', address: '' })
}
