export type DeploymentStatus = 'pending' | 'succeeded' | 'failed' | 'replaced'

export type Deployment = {
  readonly commit: string
  readonly status: DeploymentStatus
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
