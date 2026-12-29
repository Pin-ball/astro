import type { DeployedEnvironment } from './deployment'
import type { Evidence } from './project'
import type { Usage } from './usage'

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

export type RepositoryReading = RepositoryDescription & {
  readonly commit: string | null
  readonly services: readonly ServiceReading[]
  readonly unknownVariables: readonly EvidenceReading[]
  readonly environments: readonly DeployedEnvironment[]
  readonly isCodePartial: boolean
}
