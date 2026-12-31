import type { Project, ProjectLink } from '@src/domain/project'
import type { ProjectKind } from '@src/domain/projectLook'
import type { ServiceEnvironment } from '@src/domain/projectService'
import type { ProjectState } from '@src/domain/projectState'
import { resolveField } from '@src/domain/resolveField'
import { describePlatform } from '@src/domain/service'
import type { Usage } from '@src/domain/usage'

export function createLink(
  catalogKey: string,
  usage: Usage | null,
  environment: ServiceEnvironment | null = null,
): ProjectLink {
  return {
    id: `${catalogKey}-${usage}`,
    usage: resolveField(usage, null),
    resource: resolveField<string>(null, null),
    environment: resolveField(environment, null),
    isManual: false,
    isRejected: false,
    missingSince: null,
    service: { id: catalogKey, ...describePlatform(catalogKey) },
    evidence: [],
  }
}

export function createProject({
  name,
  state = 'active',
  repositories = [],
  links = [],
  questions = [],
}: Pick<Project, 'name'> &
  Partial<Pick<Project, 'state' | 'repositories' | 'links' | 'questions'>>): Project {
  return {
    id: name,
    name,
    state,
    kind: resolveField<ProjectKind>(null, null),
    color: 'blue',
    description: resolveField<string>(null, null),
    address: resolveField<string>(null, null),
    repositories,
    links,
    questions,
  }
}

export function buildProject(
  name: string,
  uses: readonly (readonly [string, Usage | null])[],
  state: ProjectState = 'active',
): Project {
  return createProject({ name, state, links: uses.map(([key, usage]) => createLink(key, usage)) })
}

export function ids(items: readonly { readonly id: string }[]): string[] {
  return items.map(({ id }) => id)
}
