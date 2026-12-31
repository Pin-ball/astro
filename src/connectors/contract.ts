import type { AccessTest } from '@src/domain/connection'
import type { InstalledPackage } from '@src/domain/dependencies/installedPackage'
import type { DeployedEnvironment, UnreleasedCommit } from '@src/domain/deployment'
import type { FailedWorkflow } from '@src/domain/repositoryHealth'
import type { OfferedRepository } from '@src/domain/repositoryOffer'
import type { RepositoryDescription, RepositoryReference } from '@src/domain/repositoryReading'
import type { ResourceReading } from '@src/domain/resource'
import type { Runtime, SupportEnd } from '@src/domain/supportEnd'
import type { VulnerablePackage } from '@src/domain/vulnerability'

export type RemoteRepository = RepositoryDescription & OfferedRepository

export type FileTree = {
  readonly paths: readonly string[]
  readonly isTruncated: boolean
}

export type FileLocation = {
  readonly commit: string
  readonly path: string
}

export type CommitRange = {
  readonly from: string
  readonly to: string
}

export type Comparison = {
  readonly count: number
  readonly oldestFirst: readonly Omit<UnreleasedCommit, 'url'>[]
}

export type CodeReader = {
  readonly listRepositories: () => Promise<RemoteRepository[]>
  readonly refreshRepository: (repository: RepositoryReference) => Promise<RemoteRepository>
  readonly findLastCommit: (repository: RepositoryReference) => Promise<string | null>
  readonly listFiles: (repository: RepositoryReference, commit: string) => Promise<FileTree>
  readonly readFile: (repository: RepositoryReference, location: FileLocation) => Promise<string>
  readonly repositoryUrl: (repository: RepositoryReference) => string
  readonly fileUrl: (
    repository: RepositoryReference,
    location: FileLocation,
    line: number | null,
  ) => string
  readonly commitUrl: (repository: RepositoryReference, commit: string) => string
  readonly comparisonUrl: (repository: RepositoryReference, range: CommitRange) => string
  readonly compareCommits: (
    repository: RepositoryReference,
    range: CommitRange,
  ) => Promise<Comparison>
  readonly listEnvironments: (repository: RepositoryReference) => Promise<DeployedEnvironment[]>
  readonly listFailedWorkflows?: (
    repository: RepositoryReference,
  ) => Promise<FailedWorkflow[] | null>
}

export type Connector = {
  readonly catalogKey: string
  readonly testAccess: () => Promise<AccessTest[]>
  readonly code?: CodeReader
  readonly listResources?: () => Promise<ResourceReading[]>
  readonly findTokenExpiry?: () => Promise<Date | null>
}

export type SecuritySources = {
  readonly findAdvisories: (packages: readonly InstalledPackage[]) => Promise<VulnerablePackage[]>
  readonly findSupportEnds: (runtimes: readonly Runtime[]) => Promise<SupportEnd[]>
}
