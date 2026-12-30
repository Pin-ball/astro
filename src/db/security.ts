import type { RepositoryReading } from '@src/domain/repositoryReading'
import type { RepositorySecurity } from '@src/domain/security'
import type { SupportEnd } from '@src/domain/supportEnd'
import type { Advisory, VulnerablePackage } from '@src/domain/vulnerability'
import type { Transaction } from './client'

type VulnerabilityRow = Omit<VulnerablePackage, 'name' | 'advisories'> &
  Omit<Advisory, 'id'> & {
    readonly package: string
    readonly advisory: string
  }

type SavedVulnerabilityRow = VulnerabilityRow & { readonly isPendingFix: boolean }

type SecurityRow = {
  readonly isAudited: boolean
  readonly vulnerabilities: readonly SavedVulnerabilityRow[]
  readonly supportEnds: readonly SupportEnd[]
}

function toRows({ name, advisories, ...installed }: VulnerablePackage): VulnerabilityRow[] {
  return advisories.map(({ id, ...advisory }) => ({
    ...installed,
    ...advisory,
    package: name,
    advisory: id,
  }))
}

async function replacePackages(
  transaction: Transaction,
  scope: { readonly repositoryId: string; readonly isPendingFix: boolean },
  packages: readonly VulnerablePackage[],
): Promise<void> {
  const { Vulnerability } = transaction.orm.public

  await Vulnerability.where(scope).deleteAll()
  await Vulnerability.createAll(
    packages.flatMap(toRows).map((row) => ({ ...row, path: [...row.path], ...scope })),
  )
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

  if (audit.kind !== 'unavailable') {
    const packages = audit.kind === 'done' ? audit.vulnerablePackages : []

    await Repository.where({ id: repositoryId }).updateFirst({
      isAudited: audit.kind === 'done' && audit.isComplete,
    })
    await replacePackages(transaction, { repositoryId, isPendingFix: false }, packages)
  }

  if (pendingFixes) {
    await replacePackages(transaction, { repositoryId, isPendingFix: true }, pendingFixes)
  }

  if (supportEnds) {
    await SupportEnd.where({ repositoryId }).deleteAll()
    await SupportEnd.createAll(supportEnds.map((supportEnd) => ({ ...supportEnd, repositoryId })))
  }
}

function toPackages(rows: readonly VulnerabilityRow[]): VulnerablePackage[] {
  const rowsByPackage = Map.groupBy(rows, ({ package: name, version }) => `${name}@${version}`)

  return [...rowsByPackage.values()].flatMap(([row, ...otherRows]) =>
    row
      ? [
          {
            manager: row.manager,
            name: row.package,
            version: row.version,
            isProduction: row.isProduction,
            path: row.path,
            advisories: [row, ...otherRows].map(
              ({ advisory, cve, title, severity, url, fixedVersion }) => ({
                id: advisory,
                cve,
                title,
                severity,
                url,
                fixedVersion,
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
