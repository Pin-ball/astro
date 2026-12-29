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
  readonly questionId: string | null
}

export type EvidenceGroup = Pick<Evidence, 'kind' | 'file'> & {
  readonly key: string
  readonly items: readonly Evidence[]
}

export type ProjectLink = Link & {
  readonly service: ServiceDescription & { readonly id: string }
  readonly evidence: readonly Evidence[]
}

export type VariableQuestion = Omit<Evidence, 'repository' | 'commit' | 'questionId'> & {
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

export function isProjectSource({
  evidence,
}: {
  readonly evidence: readonly Pick<Evidence, 'kind'>[]
}): boolean {
  return evidence.some(({ kind }) => kind === 'repository')
}

export function repositoryUrl(
  { links }: { readonly links: readonly Pick<ProjectLink, 'evidence'>[] },
  fullName: string,
): string | null {
  const source = links
    .flatMap(({ evidence }) => evidence)
    .find(({ kind, repository }) => kind === 'repository' && repository === fullName)

  return source?.url ?? null
}

export function resourceName({
  resource,
  evidence,
}: Pick<ProjectLink, 'resource' | 'evidence'>): string | null {
  const place = evidence.find(({ kind }) => kind === 'repository' || kind === 'deployment')

  return resource.value ?? place?.signal ?? null
}

export function groupEvidence(evidence: readonly Evidence[]): EvidenceGroup[] {
  const groups = new Map<string, EvidenceGroup>()

  for (const item of evidence) {
    const { repository, kind, file } = item
    const key = `${repository}:${file ?? kind}`
    const items = groups.get(key)?.items ?? []
    groups.set(key, { key, kind, file, items: [...items, item] })
  }

  return [...groups.values()]
}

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
