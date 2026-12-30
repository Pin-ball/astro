import { compareNames } from './compareNames'
import { compareVersions } from './dependencies/compareVersions'
import { mergePackages } from './dependencies/installedPackage'
import type { Project } from './project'
import type { ProjectState } from './projectState'
import type { SupportEnd } from './supportEnd'
import { mergeRuntimes } from './supportEnd'
import type { Severity, VulnerablePackage } from './vulnerability'
import { SEVERITIES } from './vulnerability'

export type RepositorySecurity = {
  readonly isAudited: boolean
  readonly vulnerablePackages: readonly VulnerablePackage[]
  readonly supportEnds: readonly SupportEnd[]
}

export type SeverityReduction = 'development' | 'paused' | 'archived'

export type PackageAlert = VulnerablePackage & {
  readonly fixedVersion: string | null
  readonly isPartlyFixed: boolean
  readonly severity: Severity
  readonly advisedSeverity: Severity
  readonly reduction: SeverityReduction | null
}

export type DependencyAlert = {
  readonly name: string
  readonly severity: Severity
  readonly packages: readonly PackageAlert[]
  readonly advisoryCount: number
}

export type SupportAlert = SupportEnd & {
  readonly severity: Severity
  readonly isOver: boolean
}

export type ProjectSecurity = {
  readonly isAudited: boolean
  readonly production: readonly PackageAlert[]
  readonly development: readonly PackageAlert[]
  readonly supportAlerts: readonly SupportAlert[]
}

const DAY_MS = 86_400_000
const ANNOUNCED_DAYS = 180
const CLOSE_DAYS = 60

function compareSeverities(first: Severity, second: Severity): number {
  return SEVERITIES.indexOf(first) - SEVERITIES.indexOf(second)
}

export function findWorstSeverity(severities: Iterable<Severity | null>): Severity | null {
  const found = new Set(severities)

  return SEVERITIES.find((severity) => found.has(severity)) ?? null
}

function lowerSeverity(severity: Severity): Severity {
  return SEVERITIES[SEVERITIES.indexOf(severity) + 1] ?? severity
}

function findReduction(isProduction: boolean, state: ProjectState): SeverityReduction | null {
  if (state !== 'active') return state

  return isProduction ? null : 'development'
}

function describePackage(vulnerable: VulnerablePackage, state: ProjectState): PackageAlert {
  const { advisories, isProduction } = vulnerable
  const sortedAdvisories = advisories.toSorted((first, second) =>
    compareSeverities(first.severity, second.severity),
  )
  const advisedSeverity = sortedAdvisories[0]?.severity ?? 'low'
  const fixedVersions = advisories
    .flatMap(({ fixedVersion }) => fixedVersion ?? [])
    .toSorted(compareVersions)
  const reduction = findReduction(isProduction, state)
  const severity = reduction ? lowerSeverity(advisedSeverity) : advisedSeverity

  return {
    ...vulnerable,
    advisories: sortedAdvisories,
    fixedVersion: fixedVersions.at(-1) ?? null,
    isPartlyFixed: fixedVersions.length > 0 && fixedVersions.length < advisories.length,
    severity,
    advisedSeverity,
    reduction: severity === advisedSeverity ? null : reduction,
  }
}

function describeSupport(supportEnd: SupportEnd, now: Date): SupportAlert[] {
  const daysLeft = (supportEnd.endsAt.getTime() - now.getTime()) / DAY_MS
  if (daysLeft > ANNOUNCED_DAYS) return []

  return [
    {
      ...supportEnd,
      severity: daysLeft > CLOSE_DAYS ? 'low' : 'moderate',
      isOver: daysLeft <= 0,
    },
  ]
}

function listPackageAlerts({
  repositories,
  state,
}: Pick<Project, 'repositories' | 'state'>): PackageAlert[] {
  const packages = repositories.flatMap(({ security }) => security.vulnerablePackages)

  return mergePackages(packages)
    .map((vulnerable) => describePackage(vulnerable, state))
    .toSorted(
      (first, second) =>
        compareSeverities(first.severity, second.severity) ||
        compareSeverities(first.advisedSeverity, second.advisedSeverity) ||
        compareNames(first, second),
    )
}

function countAdvisories(packages: readonly PackageAlert[]): number {
  const keys = packages.flatMap(({ name, advisories }) =>
    advisories.map(({ id }) => `${name} ${id}`),
  )

  return new Set(keys).size
}

export function groupByDependency(alerts: readonly PackageAlert[]): DependencyAlert[] {
  const groups = Map.groupBy(alerts, ({ name, path }) => path[0] ?? name)

  return [...groups]
    .map(([name, packages]) => ({
      name,
      severity: findWorstSeverity(packages.map(({ severity }) => severity)) ?? 'low',
      packages,
      advisoryCount: countAdvisories(packages),
    }))
    .toSorted(
      (first, second) =>
        compareSeverities(first.severity, second.severity) ||
        second.packages.length - first.packages.length ||
        compareNames(first, second),
    )
}

export function listProductionAlerts(
  project: Pick<Project, 'repositories' | 'state'>,
): PackageAlert[] {
  return listPackageAlerts(project).filter(({ isProduction }) => isProduction)
}

export function describeSecurity(
  project: Pick<Project, 'repositories' | 'state'>,
  now: Date,
): ProjectSecurity {
  const { repositories } = project
  const alerts = listPackageAlerts(project)

  return {
    isAudited: repositories.length > 0 && repositories.every(({ security }) => security.isAudited),
    production: alerts.filter(({ isProduction }) => isProduction),
    development: alerts.filter(({ isProduction }) => !isProduction),
    supportAlerts: mergeRuntimes(
      repositories.flatMap(({ security }) => security.supportEnds),
    ).flatMap((supportEnd) => describeSupport(supportEnd, now)),
  }
}
