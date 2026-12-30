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

type SecurityRow = {
  readonly isAudited: boolean
  readonly vulnerabilities: readonly VulnerabilityRow[]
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

export async function saveSecurity(
  transaction: Transaction,
  repositoryId: string,
  { audit, supportEnds }: Pick<RepositoryReading, 'audit' | 'supportEnds'>,
): Promise<void> {
  const { Repository, SupportEnd, Vulnerability } = transaction.orm.public

  if (audit.kind !== 'unavailable') {
    const packages = audit.kind === 'done' ? audit.vulnerablePackages : []

    await Repository.where({ id: repositoryId }).updateFirst({
      isAudited: audit.kind === 'done' && audit.isComplete,
    })
    await Vulnerability.where({ repositoryId }).deleteAll()
    await Vulnerability.createAll(
      packages.flatMap(toRows).map((row) => ({ ...row, path: [...row.path], repositoryId })),
    )
  }

  if (supportEnds) {
    await SupportEnd.where({ repositoryId }).deleteAll()
    await SupportEnd.createAll(supportEnds.map((supportEnd) => ({ ...supportEnd, repositoryId })))
  }
}

export function describeRepositorySecurity({
  isAudited,
  vulnerabilities,
  supportEnds,
}: SecurityRow): RepositorySecurity {
  const rowsByPackage = Map.groupBy(
    vulnerabilities,
    ({ package: name, version }) => `${name}@${version}`,
  )

  return {
    isAudited,
    vulnerablePackages: [...rowsByPackage.values()].flatMap(([row, ...otherRows]) =>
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
    ),
    supportEnds: supportEnds.map(({ product, version, url, endsAt, advisedVersion }) => ({
      product,
      version,
      url,
      endsAt,
      advisedVersion,
    })),
  }
}
