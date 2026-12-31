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

export type KnownFile = FlaggedFile & { readonly detectedAt: Date }

export type KnownWorkflow = FailedWorkflow & { readonly detectedAt: Date }

export type RepositoryHealth = {
  readonly pushedAt: Date | null
  readonly flaggedFiles: readonly KnownFile[]
  readonly failedWorkflows: readonly KnownWorkflow[] | null
}
