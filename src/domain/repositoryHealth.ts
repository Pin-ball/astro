export type FlaggedFileKind = 'committedEnv' | 'competingLockfile'

export type FlaggedFile = {
  readonly kind: FlaggedFileKind
  readonly path: string
  readonly url: string
}

export type FailedWorkflow = {
  readonly path: string
  readonly name: string
  readonly url: string
  readonly failedAt: Date
}

export type RepositoryHealth = {
  readonly pushedAt: Date | null
  readonly flaggedFiles: readonly FlaggedFile[]
  readonly failedWorkflows: readonly FailedWorkflow[] | null
}
