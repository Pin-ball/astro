import type { ActionSummary } from './actionSummary'
import { compareNames } from './compareNames'
import type { DeployedRepository } from './deployment'
import type { ProjectColor, ProjectKind, ProjectLook } from './projectLook'
import type { ProjectService } from './projectService'
import { activeLinks } from './projectService'
import type { ProjectState } from './projectState'
import { PROJECT_STATES } from './projectState'
import type { RepositoryHealth } from './repositoryHealth'
import type { ResolvedField } from './resolveField'
import type { RepositorySecurity } from './security'
import type { ServiceDescription } from './service'
import type { Usage } from './usage'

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

export type ProjectLink = ProjectService & {
  readonly service: ServiceDescription & { readonly id: string }
  readonly evidence: readonly Evidence[]
}

export type VariableQuestion = Omit<Evidence, 'repository' | 'commit' | 'questionId'> & {
  readonly isDismissed: boolean
}

export type ProjectRepository = DeployedRepository &
  RepositoryHealth & {
    readonly id: string
    readonly fullName: string
    readonly folder: string
    readonly isTracked: boolean
    readonly security: RepositorySecurity
  }

export type Project = {
  readonly id: string
  readonly name: string
  readonly state: ProjectState
  readonly kind: ResolvedField<ProjectKind>
  readonly color: ProjectColor
  readonly description: ResolvedField<string>
  readonly address: ResolvedField<string>
  readonly repositories: readonly ProjectRepository[]
  readonly links: readonly ProjectLink[]
  readonly questions: readonly VariableQuestion[]
}

export type ProjectSummary = Pick<Project, 'id' | 'name' | 'state'> & {
  readonly look: ProjectLook
  readonly description: string
  readonly serviceNames: readonly string[]
  readonly toDo: ActionSummary | null
}

type OrderedProject = Pick<Project, 'name' | 'state'>

export function isProjectSource({
  evidence,
}: {
  readonly evidence: readonly Pick<Evidence, 'kind'>[]
}): boolean {
  return evidence.some(({ kind }) => kind === 'repository')
}

export function findServiceName(
  { links }: Pick<Project, 'links'>,
  chosenUsage: Usage,
): string | null {
  const link = activeLinks(links).find(({ usage }) => usage.value === chosenUsage)

  return link?.service.name ?? null
}

export function isScannable({ repositories }: Pick<Project, 'repositories'>): boolean {
  return repositories.some(({ isTracked }) => isTracked)
}

export function isHosted(project: Pick<Project, 'links'>): boolean {
  return findServiceName(project, 'hosting') !== null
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

export function countUsedServices(projects: readonly Pick<Project, 'links'>[]): number {
  const usedLinks = projects.flatMap(({ links }) => activeLinks(links))

  return new Set(usedLinks.map(({ service }) => service.id)).size
}

export function projectLook({ kind, color }: Pick<Project, 'kind' | 'color'>): ProjectLook {
  return { kind: kind.value, color }
}

export function summarizeProject(project: Project, toDo: ActionSummary | null): ProjectSummary {
  const { id, name, state, description, links } = project
  const serviceNames = new Set(activeLinks(links).map(({ service }) => service.name))

  return {
    id,
    name,
    state,
    look: projectLook(project),
    description: description.value ?? '',
    serviceNames: [...serviceNames],
    toDo,
  }
}

export function compareProjects(first: OrderedProject, second: OrderedProject): number {
  return (
    PROJECT_STATES.indexOf(first.state) - PROJECT_STATES.indexOf(second.state) ||
    compareNames(first, second)
  )
}
