import type { RepositoryReading } from '@src/domain/repositoryReading'
import type { RepositorySecurity } from '@src/domain/security'
import type { SupportEnd } from '@src/domain/supportEnd'
import type { Advisory, KnownPackage, VulnerablePackage } from '@src/domain/vulnerability'
import type { Transaction } from './client'
import { compareRows } from './compareRows'

type VulnerabilityRow = Omit<VulnerablePackage, 'name' | 'advisories'> &
  Omit<Advisory, 'id'> & {
    readonly package: string
    readonly advisoryId: string
  }

type ScopedRow = Omit<VulnerabilityRow, 'dependencyPath'> & {
  readonly dependencyPath: string[]
  readonly repositoryId: string
  readonly isPendingFix: boolean
}

type SavedRow = VulnerabilityRow & { readonly isPendingFix: boolean; readonly detectedAt: Date }

type PackagesByScope = {
  readonly current: readonly VulnerablePackage[] | null
  readonly pendingFixes: readonly VulnerablePackage[] | null
}

type SecurityRow = {
  readonly isAudited: boolean
  readonly vulnerabilities: readonly SavedRow[]
  readonly supportEnds: readonly SupportEnd[]
}

function toRows({ name, advisories, ...installed }: VulnerablePackage): VulnerabilityRow[] {
  return advisories.map(({ id, ...advisory }) => ({
    ...installed,
    ...advisory,
    package: name,
    advisoryId: id,
  }))
}

function vulnerabilityKey({
  isPendingFix,
  package: name,
  version,
  advisoryId,
}: Pick<ScopedRow, 'isPendingFix' | 'package' | 'version' | 'advisoryId'>): string {
  return JSON.stringify([isPendingFix, name, version, advisoryId])
}

function toScopedRows(
  repositoryId: string,
  isPendingFix: boolean,
  packages: readonly VulnerablePackage[],
): ScopedRow[] {
  return packages
    .flatMap(toRows)
    .map((row) => ({ ...row, dependencyPath: [...row.dependencyPath], repositoryId, isPendingFix }))
}

async function saveVulnerabilities(
  transaction: Transaction,
  repositoryId: string,
  packages: PackagesByScope,
): Promise<void> {
  const { Vulnerability } = transaction.orm.public
  const knownRows = await Vulnerability.where({ repositoryId }).all()
  const isRead = ({ isPendingFix }: Pick<ScopedRow, 'isPendingFix'>): boolean =>
    (isPendingFix ? packages.pendingFixes : packages.current) !== null

  const { created, updated, removedIds } = compareRows({
    previousRows: knownRows.filter(isRead),
    nextRows: [
      ...toScopedRows(repositoryId, false, packages.current ?? []),
      ...toScopedRows(repositoryId, true, packages.pendingFixes ?? []),
    ],
    keyOf: vulnerabilityKey,
    findOrigin: (row) =>
      knownRows
        .filter((known) => known.package === row.package && known.advisoryId === row.advisoryId)
        .map(({ detectedAt }) => detectedAt)
        .toSorted((first, second) => first.getTime() - second.getTime())[0],
    now: new Date(),
  })

  await Vulnerability.where((row) => row.id.in(removedIds)).deleteAll()
  for (const { id, values } of updated) await Vulnerability.where({ id }).updateFirst(values)
  await Vulnerability.createAll(created)
}

export async function saveSecurity(
  transaction: Transaction,
  repositoryId: string,
  {
    audit,
    supportEnds,
    pendingFixes,
  }: Pick<RepositoryReading, 'audit' | 'supportEnds' | 'pendingFixes'>,
): Promise<void> {
  const { Repository, SupportEnd } = transaction.orm.public
  const auditedPackages = audit.kind === 'done' ? audit.vulnerablePackages : []

  await saveVulnerabilities(transaction, repositoryId, {
    current: audit.kind === 'unavailable' ? null : auditedPackages,
    pendingFixes,
  })

  if (audit.kind !== 'unavailable') {
    await Repository.where({ id: repositoryId }).updateFirst({
      isAudited: audit.kind === 'done' && audit.isComplete,
    })
  }

  if (supportEnds) {
    await SupportEnd.where({ repositoryId }).deleteAll()
    await SupportEnd.createAll(supportEnds.map((supportEnd) => ({ ...supportEnd, repositoryId })))
  }
}

function toPackages(rows: readonly SavedRow[]): KnownPackage[] {
  const rowsByPackage = Map.groupBy(rows, ({ package: name, version }) => `${name}@${version}`)

  return [...rowsByPackage.values()].flatMap(([row, ...otherRows]) =>
    row
      ? [
          {
            manager: row.manager,
            name: row.package,
            version: row.version,
            isProduction: row.isProduction,
            dependencyPath: row.dependencyPath,
            advisories: [row, ...otherRows].map(
              ({ advisoryId, cve, title, severity, url, fixedVersion, detectedAt }) => ({
                id: advisoryId,
                cve,
                title,
                severity,
                url,
                fixedVersion,
                detectedAt,
              }),
            ),
          },
        ]
      : [],
  )
}

export function describeRepositorySecurity({
  isAudited,
  vulnerabilities,
  supportEnds,
}: SecurityRow): RepositorySecurity {
  return {
    isAudited,
    vulnerablePackages: toPackages(vulnerabilities.filter(({ isPendingFix }) => !isPendingFix)),
    pendingFixes: toPackages(vulnerabilities.filter(({ isPendingFix }) => isPendingFix)),
    supportEnds: supportEnds.map(({ product, version, url, endsAt, advisedVersion }) => ({
      product,
      version,
      url,
      endsAt,
      advisedVersion,
    })),
  }
}
