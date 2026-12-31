export type ResourceState = 'active' | 'paused' | 'blocked' | 'unhealthy' | 'unknown'

export type ResourceStage = 'development' | 'production'

export type Metric = 'computeTime' | 'egress' | 'databaseSize' | 'storageSize' | 'users'

export type MeasureReading = {
  readonly metric: Metric
  readonly value: number
  readonly limit: number | null
  readonly resetsAt: Date | null
}

export type ResourceReading = {
  readonly externalId: string
  readonly name: string
  readonly url: string
  readonly state: ResourceState
  readonly region: string | null
  readonly version: string | null
  readonly stage: ResourceStage | null
  readonly lastActiveAt: Date | null
  readonly measures: readonly MeasureReading[] | null
}
