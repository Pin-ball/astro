import type { DeployedEnvironment } from '@src/domain/deployment'
import type { RepositoryDescription, RepositoryReference } from '@src/domain/repositoryReading'

export type RemoteRepository = RepositoryDescription & {
  readonly isArchived: boolean
  readonly isFork: boolean
  readonly pushedAt: Date | null
}

export type FileTree = {
  readonly paths: readonly string[]
  readonly isTruncated: boolean
}

export type FileLocation = {
  readonly commit: string
  readonly path: string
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
  readonly listEnvironments: (repository: RepositoryReference) => Promise<DeployedEnvironment[]>
}

export type Connector = {
  readonly catalogKey: string
  readonly code?: CodeReader
}
