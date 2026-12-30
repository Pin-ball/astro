import type { DeployedEnvironment, DeploymentWithUrl, UnreleasedWork } from './deployment'
import type { Evidence } from './project'
import type { ProjectKind } from './projectLook'
import type { FailedWorkflow, FlaggedFile } from './repositoryHealth'
import type { SupportEnd } from './supportEnd'
import type { Usage } from './usage'
import type { VulnerablePackage } from './vulnerability'

export type EvidenceReading = Omit<Evidence, 'id' | 'repository' | 'questionId'>

export type ServiceReading = {
  readonly catalogKey: string
  readonly usage: Usage | null
  readonly evidence: readonly EvidenceReading[]
}

export type RepositoryReference = {
  readonly externalId: string
  readonly fullName: string
  readonly defaultBranch: string
}

export type RepositoryDescription = RepositoryReference & {
  readonly description: string | null
  readonly address: string | null
}

export type AuditReading =
  | {
      readonly kind: 'done'
      readonly isComplete: boolean
      readonly vulnerablePackages: readonly VulnerablePackage[]
    }
  | { readonly kind: 'impossible' }
  | { readonly kind: 'unavailable' }

export type RepositoryReading = RepositoryDescription & {
  readonly pushedAt: Date | null
  readonly commit: string | null
  readonly kind: ProjectKind | null
  readonly services: readonly ServiceReading[]
  readonly unknownVariables: readonly EvidenceReading[]
  readonly environments: readonly DeployedEnvironment<DeploymentWithUrl>[]
  readonly unreleased: UnreleasedWork | null
  readonly audit: AuditReading
  readonly supportEnds: readonly SupportEnd[] | null
  readonly pendingFixes: readonly VulnerablePackage[] | null
  readonly flaggedFiles: readonly FlaggedFile[] | null
  readonly failedWorkflows: readonly FailedWorkflow[] | null
  readonly isCodePartial: boolean
}
