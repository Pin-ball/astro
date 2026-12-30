import { ConnectorError } from '@src/connectors/ConnectorError'
import type { CodeReader } from '@src/connectors/contract'
import { readDependencies } from '@src/domain/dependencies/readDependencies'
import type { DeployedEnvironment } from '@src/domain/deployment'
import { findProduction } from '@src/domain/deployment'
import { listDependencyFiles } from '@src/domain/detection/repositoryFiles'
import type { AuditReading, RepositoryReference } from '@src/domain/repositoryReading'
import type { VulnerablePackage } from '@src/domain/vulnerability'
import { keepFixedAdvisories } from '@src/domain/vulnerability'
import { nullWhenUnavailable } from './nullWhenUnavailable'
import { readContents } from './readContents'
import type { RepositorySources } from './readRepository'

type LastReading = {
  readonly commit: string | null
  readonly audit: AuditReading
  readonly environments: readonly DeployedEnvironment[]
}

async function readOnlineContents(
  code: CodeReader,
  repository: RepositoryReference,
  commit: string,
): Promise<Map<string, string> | null> {
  try {
    const { paths, isTruncated } = await code.listFiles(repository, commit)

    return isTruncated
      ? null
      : await readContents(code, repository, commit, listDependencyFiles(paths))
  } catch (error) {
    if (error instanceof ConnectorError && error.failure === 'not-found') return new Map()

    throw error
  }
}

export async function readPendingFixes(
  { code, security }: RepositorySources,
  repository: RepositoryReference,
  { commit, audit, environments }: LastReading,
): Promise<VulnerablePackage[] | null> {
  const production = findProduction(environments)
  if (audit.kind === 'unavailable') return null
  if (production?.online === null && production.isTruncated) return null
  if (audit.kind === 'impossible' || !audit.isComplete) return []
  if (!production?.online || production.online.commit === commit) return []

  const contents = await readOnlineContents(code, repository, production.online.commit)
  if (!contents) return null

  const { packages, unreadableFiles } = readDependencies(contents)
  if (unreadableFiles.length > 0) return null
  if (!packages) return []

  const productionPackages = packages.filter(({ isProduction }) => isProduction)
  const vulnerablePackages = await nullWhenUnavailable(security.findAdvisories(productionPackages))

  return vulnerablePackages && keepFixedAdvisories(vulnerablePackages, audit.vulnerablePackages)
}
