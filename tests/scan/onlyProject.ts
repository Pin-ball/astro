import type { DatabaseSession } from '@src/db/client'
import { readProjects } from '@src/db/projects'
import type { Project } from '@src/domain/project'

export async function onlyProject(database: DatabaseSession): Promise<Project> {
  const [project, ...others] = await readProjects(database)
  if (!project || others.length > 0) throw new Error('Expected exactly one project')

  return project
}
