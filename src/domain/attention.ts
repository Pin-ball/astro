import { daysUntil } from '@src/lib/calendar'
import { compareNames } from './compareNames'
import type { UpdateCommand } from './dependencies/updateCommands'
import { listUpdateCommands } from './dependencies/updateCommands'
import type { LiveEnvironment } from './deployment'
import { folderOf } from './fileName'
import type { Project, ProjectLink, ProjectRepository, VariableQuestion } from './project'
import { projectLook } from './project'
import type { ProjectLook } from './projectLook'
import { activeLinks } from './projectService'
import type { KnownFile, KnownWorkflow } from './repositoryHealth'
import type { DependencyAlert, PackageAlert, SupportAlert } from './security'
import {
  describeSecurity,
  findWorstSeverity,
  groupByDependency,
  listPendingFixes,
} from './security'
import type { Severity } from './vulnerability'
import { SEVERITIES } from './vulnerability'

export const LEVELS = [...SEVERITIES, 'info'] as const

export type Level = (typeof LEVELS)[number]

export const ACTION_ENVIRONMENTS = ['production', 'preview', 'development'] as const

export type ActionEnvironment = (typeof ACTION_ENVIRONMENTS)[number]

export type TokenExpiry = {
  readonly platform: string
  readonly expiresAt: Date
}

type RepositoryName = Pick<ProjectRepository, 'fullName'>

type Cause =
  | {
      readonly kind: 'committedEnv'
      readonly repository: RepositoryName
      readonly file: KnownFile
    }
  | {
      readonly kind: 'failedDeployment'
      readonly repository: RepositoryName
      readonly environment: LiveEnvironment
    }
  | {
      readonly kind: 'vulnerableDependency'
      readonly dependency: DependencyAlert
      readonly isProduction: boolean
      readonly commands: readonly UpdateCommand[]
    }
  | {
      readonly kind: 'pendingFix'
      readonly repository: ProjectRepository
      readonly packages: readonly PackageAlert[]
    }
  | { readonly kind: 'supportEnd'; readonly supportEnd: SupportAlert }
  | {
      readonly kind: 'failedWorkflow'
      readonly repository: RepositoryName
      readonly workflow: KnownWorkflow
    }
  | {
      readonly kind: 'competingLockfiles'
      readonly repository: RepositoryName
      readonly folder: string
      readonly files: readonly KnownFile[]
    }
  | { readonly kind: 'missingLink'; readonly link: ProjectLink }
  | { readonly kind: 'unknownUsage'; readonly link: ProjectLink }
  | { readonly kind: 'unknownVariable'; readonly question: VariableQuestion }
  | { readonly kind: 'inactivity'; readonly pushedAt: Date }

type Finding = Cause & {
  readonly key: string
  readonly level: Level
}

type Identity = {
  readonly id: string
  readonly level: Level
}

export type ActionProject = Pick<Project, 'id' | 'name'> & { readonly look: ProjectLook }

export type ProjectAction = Cause & Identity & { readonly project: ActionProject }

export type VulnerableDependencyAction = Extract<
  ProjectAction,
  { readonly kind: 'vulnerableDependency' }
>

export type DependencyUpdate = Identity & {
  readonly kind: 'dependencyUpdate'
  readonly name: string
  readonly occurrences: readonly VulnerableDependencyAction[]
}

type RuntimeUpdate = Identity & {
  readonly kind: 'runtimeUpdate'
  readonly supportEnd: SupportAlert
  readonly projects: readonly ActionProject[]
}

type TokenAction = Identity & TokenExpiry & { readonly kind: 'tokenExpiry' }

export type RequiredAction =
  | Exclude<ProjectAction, { readonly kind: 'vulnerableDependency' | 'supportEnd' }>
  | DependencyUpdate
  | RuntimeUpdate
  | TokenAction

const KINDS_WITH_OWN_BLOCK = [
  'vulnerableDependency',
  'supportEnd',
  'missingLink',
  'unknownUsage',
  'unknownVariable',
] as const

export type StandaloneAction = Exclude<
  ProjectAction,
  { readonly kind: (typeof KINDS_WITH_OWN_BLOCK)[number] }
>

const CLOSE_DEADLINE_DAYS = 30
const ANNOUNCED_DEADLINE_DAYS = 60
const INACTIVE_YEARS = 1

function deadlineLevel(endsAt: Date, now: Date): Level | null {
  const daysLeft = daysUntil(endsAt, now)
  if (daysLeft > ANNOUNCED_DEADLINE_DAYS) return null

  return daysLeft > CLOSE_DEADLINE_DAYS ? 'moderate' : 'high'
}

function lowerSeverity(severity: Severity): Severity {
  return SEVERITIES[SEVERITIES.indexOf(severity) + 1] ?? severity
}

function levelFor(severity: Severity, { state }: Pick<Project, 'state'>): Level {
  return state === 'active' ? severity : lowerSeverity(severity)
}

function listSecurityFindings(project: Project, now: Date): Finding[] {
  const { production, development, supportAlerts } = describeSecurity(project, now)
  const dependencies = [
    ...groupByDependency(production).map((dependency) => ({ dependency, isProduction: true })),
    ...groupByDependency(development).map((dependency) => ({ dependency, isProduction: false })),
  ]

  return [
    ...dependencies.map(
      ({ dependency, isProduction }): Finding => ({
        kind: 'vulnerableDependency',
        key: `${isProduction ? 'production' : 'development'}:${dependency.name}`,
        level: dependency.severity,
        dependency,
        isProduction,
        commands: listUpdateCommands(dependency.name, dependency.packages),
      }),
    ),
    ...supportAlerts.map(
      (supportEnd): Finding => ({
        kind: 'supportEnd',
        key: `${supportEnd.product}@${supportEnd.version}`,
        level: supportEnd.severity,
        supportEnd,
      }),
    ),
  ]
}

function listPendingFixFindings(repository: ProjectRepository): Finding[] {
  const packages = listPendingFixes(repository)
  const level = findWorstSeverity(packages.map(({ severity }) => severity))

  return level ? [{ kind: 'pendingFix', key: repository.id, level, repository, packages }] : []
}

function listDeploymentFindings(project: Project, repository: ProjectRepository): Finding[] {
  return repository.environments
    .filter(({ latest }) => latest.status === 'failed')
    .map((environment) => ({
      kind: 'failedDeployment',
      key: `${repository.id}:${environment.name}`,
      level: levelFor(environment.isProduction ? 'critical' : 'moderate', project),
      repository,
      environment,
    }))
}

function listFileFindings({ flaggedFiles, ...repository }: ProjectRepository): Finding[] {
  const lockfiles = flaggedFiles.filter(({ kind }) => kind === 'competingLockfile')

  return [
    ...flaggedFiles
      .filter(({ kind }) => kind === 'committedEnv')
      .map(
        (file): Finding => ({
          kind: 'committedEnv',
          key: `${repository.id}:${file.path}`,
          level: 'critical',
          repository,
          file,
        }),
      ),
    ...[...Map.groupBy(lockfiles, ({ path }) => folderOf(path))].map(
      ([folder, files]): Finding => ({
        kind: 'competingLockfiles',
        key: `${repository.id}:${folder}`,
        level: 'low',
        repository,
        folder,
        files,
      }),
    ),
  ]
}

function listWorkflowFindings(project: Project, repository: ProjectRepository): Finding[] {
  return (repository.failedWorkflows ?? []).map((workflow) => ({
    kind: 'failedWorkflow',
    key: `${repository.id}:${workflow.path}`,
    level: levelFor('moderate', project),
    repository,
    workflow,
  }))
}

function listLinkFindings({ links, questions }: Project): Finding[] {
  const usedLinks = activeLinks(links)

  return [
    ...usedLinks
      .filter(({ missingSince }) => missingSince !== null)
      .map((link): Finding => ({ kind: 'missingLink', key: link.id, level: 'info', link })),
    ...usedLinks
      .filter(({ usage }) => usage.value === null)
      .map((link): Finding => ({ kind: 'unknownUsage', key: link.id, level: 'info', link })),
    ...questions
      .filter(({ isDismissed }) => !isDismissed)
      .map(
        (question): Finding => ({
          kind: 'unknownVariable',
          key: question.id,
          level: 'info',
          question,
        }),
      ),
  ]
}

function findInactivity({ state, repositories }: Project, now: Date): Finding[] {
  const pushes = repositories.flatMap(({ pushedAt }) => pushedAt?.getTime() ?? [])
  if (state !== 'active' || pushes.length === 0) return []

  const pushedAt = new Date(Math.max(...pushes))
  const limit = new Date(now)
  limit.setUTCFullYear(limit.getUTCFullYear() - INACTIVE_YEARS)

  return pushedAt > limit ? [] : [{ kind: 'inactivity', key: '', level: 'info', pushedAt }]
}

function createId(...parts: readonly string[]): string {
  return parts.join('~').replaceAll(/[^\w.-]+/g, '~')
}

export function compareLevels(
  first: Pick<Identity, 'level'>,
  second: Pick<Identity, 'level'>,
): number {
  return LEVELS.indexOf(first.level) - LEVELS.indexOf(second.level)
}

export function projectsOf(action: RequiredAction): readonly ActionProject[] {
  switch (action.kind) {
    case 'dependencyUpdate':
      return [...new Map(action.occurrences.map(({ project }) => [project.id, project])).values()]
    case 'runtimeUpdate':
      return action.projects
    case 'tokenExpiry':
      return []
    default:
      return [action.project]
  }
}

export function packagesOf(action: RequiredAction): readonly PackageAlert[] {
  switch (action.kind) {
    case 'dependencyUpdate':
      return action.occurrences.flatMap(({ dependency }) => dependency.packages)
    case 'pendingFix':
      return action.packages
    default:
      return []
  }
}

export function listKeywords(action: RequiredAction): string[] {
  return packagesOf(action).flatMap(({ name, advisories }) => [
    name,
    ...advisories.flatMap(({ id, cve }) => (cve ? [id, cve] : [id])),
  ])
}

export function listAdvisoryIds(action: RequiredAction): string[] {
  const advisories = packagesOf(action).flatMap((alert) => alert.advisories)

  return [...new Set(advisories.map(({ id }) => id))]
}

export function environmentOf(action: RequiredAction): ActionEnvironment {
  switch (action.kind) {
    case 'dependencyUpdate':
      return action.occurrences.some(({ isProduction }) => isProduction)
        ? 'production'
        : 'development'
    case 'failedDeployment':
      return action.environment.isProduction ? 'production' : 'preview'
    default:
      return 'production'
  }
}

function isOutsideProduction(action: RequiredAction): boolean {
  return environmentOf(action) !== 'production'
}

function sortName(action: RequiredAction): { readonly name: string } {
  const [project, ...otherProjects] = projectsOf(action)

  return project && otherProjects.length === 0 ? project : { name: '' }
}

export function listProjectActions(project: Project, now: Date): ProjectAction[] {
  const { id, name, repositories } = project
  const look = projectLook(project)
  const findings = [
    ...repositories.flatMap((repository) => [
      ...listFileFindings(repository),
      ...listDeploymentFindings(project, repository),
      ...listPendingFixFindings(repository),
      ...listWorkflowFindings(project, repository),
    ]),
    ...listSecurityFindings(project, now),
    ...listLinkFindings(project),
    ...findInactivity(project, now),
  ]

  return findings
    .map(({ key, ...finding }) => ({
      ...finding,
      id: createId(finding.kind, id, key),
      project: { id, name, look },
    }))
    .toSorted(compareLevels)
}

function mergeDependencies(actions: readonly VulnerableDependencyAction[]): DependencyUpdate[] {
  const sortedActions = actions.toSorted(
    (first, second) =>
      compareLevels(first, second) || Number(second.isProduction) - Number(first.isProduction),
  )
  const groups = Map.groupBy(sortedActions, ({ dependency }) => dependency.name)

  return [...groups].flatMap(([name, occurrences]) =>
    occurrences.slice(0, 1).map(({ level }) => ({
      kind: 'dependencyUpdate',
      id: createId('dependencyUpdate', name),
      level,
      name,
      occurrences,
    })),
  )
}

function mergeRuntimeUpdates(
  actions: readonly Extract<ProjectAction, { readonly kind: 'supportEnd' }>[],
): RuntimeUpdate[] {
  const groups = Map.groupBy(
    actions,
    ({ supportEnd: { product, version } }) => `${product}~${version}`,
  )

  return [...groups].flatMap(([key, group]) =>
    group.slice(0, 1).map(({ level, supportEnd }) => ({
      kind: 'runtimeUpdate',
      id: createId('runtimeUpdate', key),
      level,
      supportEnd,
      projects: group.map(({ project }) => project),
    })),
  )
}

export function isStandalone(action: ProjectAction): action is StandaloneAction {
  return !KINDS_WITH_OWN_BLOCK.some((kind) => kind === action.kind)
}

export function tokenActionId(platform: string): string {
  return createId('tokenExpiry', platform)
}

function listTokenActions(tokens: readonly TokenExpiry[], now: Date): RequiredAction[] {
  return tokens.flatMap(({ platform, expiresAt }) => {
    const level = deadlineLevel(expiresAt, now)

    return level
      ? [
          {
            kind: 'tokenExpiry',
            id: tokenActionId(platform),
            level,
            platform,
            expiresAt,
          },
        ]
      : []
  })
}

export function listActions(
  projects: readonly Project[],
  tokens: readonly TokenExpiry[],
  now: Date,
): RequiredAction[] {
  const actions = projects.flatMap((project) => listProjectActions(project, now))

  return [
    ...listTokenActions(tokens, now),
    ...mergeDependencies(actions.filter((action) => action.kind === 'vulnerableDependency')),
    ...mergeRuntimeUpdates(actions.filter((action) => action.kind === 'supportEnd')),
    ...actions.filter(
      (action) => action.kind !== 'vulnerableDependency' && action.kind !== 'supportEnd',
    ),
  ].toSorted(
    (first, second) =>
      compareLevels(first, second) ||
      Number(isOutsideProduction(first)) - Number(isOutsideProduction(second)) ||
      compareNames(sortName(first), sortName(second)),
  )
}
