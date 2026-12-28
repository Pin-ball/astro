export type RepositoryReference = {
  readonly externalId: string
  readonly fullName: string
  readonly defaultBranch: string
}

export type RemoteRepository = RepositoryReference & {
  readonly description: string | null
  readonly address: string | null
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

export type Deployment = {
  readonly commit: string
  readonly status: 'pending' | 'succeeded' | 'failed' | 'replaced'
  readonly address: string | null
  readonly createdAt: Date
}

export type DeployedEnvironment = {
  readonly name: string
  readonly isProduction: boolean
  readonly latest: Deployment
  readonly online: Deployment | null
  readonly isTruncated: boolean
}

export type CodeReader = {
  readonly listRepositories: () => Promise<RemoteRepository[]>
  readonly findLastCommit: (repository: RepositoryReference) => Promise<string | null>
  readonly listFiles: (repository: RepositoryReference, commit: string) => Promise<FileTree>
  readonly readFile: (repository: RepositoryReference, location: FileLocation) => Promise<string>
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
