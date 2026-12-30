import { ConnectorError } from '@src/connectors/ConnectorError'
import type { SecuritySources } from '@src/connectors/contract'
import type { InstalledPackage } from '@src/domain/dependencies/installedPackage'
import type { AuditReading, RepositoryReading } from '@src/domain/repositoryReading'
import type { Runtime } from '@src/domain/supportEnd'

type SecurityInput = {
  readonly isTruncated: boolean
  readonly isComplete: boolean
  readonly packages: readonly InstalledPackage[] | null
  readonly runtimes: readonly Runtime[]
}

async function nullWhenUnavailable<Value>(reading: Promise<Value>): Promise<Value | null> {
  try {
    return await reading
  } catch (error) {
    if (error instanceof ConnectorError) return null

    throw error
  }
}

async function audit(
  { findAdvisories }: SecuritySources,
  { isComplete, packages }: Pick<SecurityInput, 'isComplete' | 'packages'>,
): Promise<AuditReading> {
  if (!packages) return { kind: 'impossible' }

  const vulnerablePackages = await nullWhenUnavailable(findAdvisories(packages))

  return vulnerablePackages
    ? { kind: 'done', isComplete, vulnerablePackages }
    : { kind: 'unavailable' }
}

export async function readSecurity(
  sources: SecuritySources,
  { isTruncated, isComplete, packages, runtimes }: SecurityInput,
): Promise<Pick<RepositoryReading, 'audit' | 'supportEnds'>> {
  if (isTruncated) return { audit: { kind: 'unavailable' }, supportEnds: null }

  const [auditReading, supportEnds] = await Promise.all([
    audit(sources, { isComplete, packages }),
    nullWhenUnavailable(sources.findSupportEnds(runtimes)),
  ])

  return { audit: auditReading, supportEnds }
}
