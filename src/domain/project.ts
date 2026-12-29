import { compareNames } from './compareNames'
import type { Link } from './link'
import { activeLinks } from './link'
import type { ProjectState } from './projectState'
import { PROJECT_STATES } from './projectState'
import type { ResolvedField } from './resolveField'
import type { ServiceDescription } from './service'

export type EvidenceKind = 'package' | 'variable' | 'file' | 'deployment' | 'repository'

export type Evidence = {
  readonly id: string
  readonly repository: string
  readonly commit: string | null
  readonly file: string | null
  readonly line: number | null
  readonly kind: EvidenceKind
  readonly signal: string
  readonly url: string
}

export type ProjectLink = Link & {
  readonly service: ServiceDescription & { readonly id: string }
  readonly evidence: readonly Evidence[]
}

export type VariableQuestion = Omit<Evidence, 'repository' | 'commit'> & {
  readonly isDismissed: boolean
}

export type ProjectRepository = {
  readonly id: string
  readonly fullName: string
  readonly path: string
}

export type Project = {
  readonly id: string
  readonly name: string
  readonly state: ProjectState
  readonly description: ResolvedField<string>
  readonly address: ResolvedField<string>
  readonly repositories: readonly ProjectRepository[]
  readonly links: readonly ProjectLink[]
  readonly questions: readonly VariableQuestion[]
}

export type ProjectSummary = Pick<Project, 'id' | 'name' | 'state'> & {
  readonly description: string
  readonly serviceNames: readonly string[]
}

type OrderedProject = Pick<Project, 'name' | 'state'>

export function countOpenQuestions(projects: readonly Pick<Project, 'questions'>[]): number {
  return projects.flatMap(({ questions }) => questions).filter(({ isDismissed }) => !isDismissed)
    .length
}

export function summarizeProject({ id, name, state, description, links }: Project): ProjectSummary {
  const serviceNames = new Set(activeLinks(links).map(({ service }) => service.name))

  return {
    id,
    name,
    state,
    description: description.value ?? '',
    serviceNames: [...serviceNames],
  }
}

export function compareProjects(first: OrderedProject, second: OrderedProject): number {
  return (
    PROJECT_STATES.indexOf(first.state) - PROJECT_STATES.indexOf(second.state) ||
    compareNames(first, second)
  )
}
