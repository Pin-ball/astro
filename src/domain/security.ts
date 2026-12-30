import { daysUntil } from '@src/lib/calendar'
import { compareNames } from './compareNames'
import { compareVersions } from './dependencies/compareVersions'
import { mergePackages } from './dependencies/installedPackage'
import type { Project, ProjectRepository } from './project'
import type { SupportEnd } from './supportEnd'
import { mergeRuntimes } from './supportEnd'
import type { Severity, VulnerablePackage } from './vulnerability'
import { advisoryKey, SEVERITIES } from './vulnerability'

export type RepositorySecurity = {
  readonly isAudited: boolean
  readonly vulnerablePackages: readonly VulnerablePackage[]
  readonly pendingFixes: readonly VulnerablePackage[]
  readonly supportEnds: readonly SupportEnd[]
}

export type PackageAlert = VulnerablePackage & {
  readonly fixedVersion: string | null
  readonly isPartlyFixed: boolean
  readonly severity: Severity
}

export type DependencyAlert = {
  readonly name: string
  readonly severity: Severity
  readonly packages: readonly PackageAlert[]
  readonly advisoryCount: number
}

export type VulnerabilitySummary = {
  readonly severity: Severity | null
  readonly vulnerableDependencyCount: number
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

const ANNOUNCED_DAYS = 180
const CLOSE_DAYS = 60

function compareSeverities(first: Severity, second: Severity): number {
  return SEVERITIES.indexOf(first) - SEVERITIES.indexOf(second)
}

export function findWorstSeverity(severities: Iterable<Severity | null>): Severity | null {
  const found = new Set(severities)

  return SEVERITIES.find((severity) => found.has(severity)) ?? null
}

function describePackage(vulnerable: VulnerablePackage): PackageAlert {
  const { advisories } = vulnerable
  const sortedAdvisories = advisories.toSorted((first, second) =>
    compareSeverities(first.severity, second.severity),
  )
  const fixedVersions = advisories
    .flatMap(({ fixedVersion }) => fixedVersion ?? [])
    .toSorted(compareVersions)

  return {
    ...vulnerable,
    advisories: sortedAdvisories,
    fixedVersion: fixedVersions.at(-1) ?? null,
    isPartlyFixed: fixedVersions.length > 0 && fixedVersions.length < advisories.length,
    severity: sortedAdvisories[0]?.severity ?? 'low',
  }
}

function describeSupport(supportEnd: SupportEnd, now: Date): SupportAlert[] {
  const daysLeft = daysUntil(supportEnd.endsAt, now)
  if (daysLeft > ANNOUNCED_DAYS) return []

  return [
    {
      ...supportEnd,
      severity: daysLeft > CLOSE_DAYS ? 'low' : 'moderate',
      isOver: daysLeft <= 0,
    },
  ]
}

function describePackages(packages: readonly VulnerablePackage[]): PackageAlert[] {
  return mergePackages(packages)
    .map(describePackage)
    .toSorted(
      (first, second) =>
        compareSeverities(first.severity, second.severity) || compareNames(first, second),
    )
}

function listPackageAlerts({ repositories }: Pick<Project, 'repositories'>): PackageAlert[] {
  return describePackages(repositories.flatMap(({ security }) => security.vulnerablePackages))
}

export function listPendingFixes({
  security,
}: Pick<ProjectRepository, 'security'>): PackageAlert[] {
  return describePackages(security.pendingFixes)
}

export function countAdvisories(packages: readonly PackageAlert[]): number {
  const keys = packages.flatMap(({ name, advisories }) =>
    advisories.map((advisory) => advisoryKey(name, advisory)),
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

export function summarizeVulnerabilities(
  project: Pick<Project, 'repositories'>,
): VulnerabilitySummary {
  const alerts = listProductionAlerts(project)

  return {
    severity: findWorstSeverity(alerts.map(({ severity }) => severity)),
    vulnerableDependencyCount: groupByDependency(alerts).length,
  }
}

export function listProductionAlerts(project: Pick<Project, 'repositories'>): PackageAlert[] {
  return listPackageAlerts(project).filter(({ isProduction }) => isProduction)
}

export function describeSecurity(
  project: Pick<Project, 'repositories'>,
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
