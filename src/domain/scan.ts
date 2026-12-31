import type { NewsSummary } from './news'

export type ConnectorFailure =
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'rate-limited'
  | 'unavailable'
  | 'unexpected-response'

export type StepFailure = ConnectorFailure | 'unexpected'

export type ScanStep = {
  readonly repositoryId: string | null
  readonly platform: string | null
  readonly state: 'pending' | 'running' | 'done' | 'failed'
  readonly failure: StepFailure | null
  readonly isPartial: boolean
  readonly newServices: number
  readonly missingServices: number
  readonly resolvedActions: number
  readonly hasNewCode: boolean
  readonly hasNewVersion: boolean
}

export type SavedScan = {
  readonly id: string
  readonly isFirst: boolean
  readonly startedAt: string
  readonly finishedAt: string | null
  readonly steps: readonly ScanStep[]
}

export type Scan = SavedScan & { readonly news: NewsSummary | null }

export type Rescan = {
  readonly scanId: string
  readonly repositoryIds: readonly string[]
  readonly platforms: readonly string[]
}

export type StepResponse = {
  readonly hasRun: boolean
  readonly scan: Scan
}

export type ScanSummary = {
  readonly total: number
  readonly finished: number
  readonly read: number
  readonly failed: number
  readonly failedPlatforms: number
  readonly partial: number
  readonly newServices: number
  readonly missingServices: number
  readonly resolvedActions: number
  readonly newCode: number
  readonly newVersions: number
}

export function summarizeScan({ steps }: Pick<Scan, 'steps'>): ScanSummary {
  function count(matches: (step: ScanStep) => boolean): number {
    return steps.filter(matches).length
  }

  return {
    total: steps.length,
    finished: count((step) => step.state === 'done' || step.state === 'failed'),
    read: count((step) => step.repositoryId !== null && step.state === 'done'),
    failed: count((step) => step.repositoryId !== null && step.state === 'failed'),
    failedPlatforms: count((step) => step.platform !== null && step.state === 'failed'),
    partial: count((step) => step.isPartial),
    newServices: steps.reduce((sum, step) => sum + step.newServices, 0),
    missingServices: steps.reduce((sum, step) => sum + step.missingServices, 0),
    resolvedActions: steps.reduce((sum, step) => sum + step.resolvedActions, 0),
    newCode: count((step) => step.hasNewCode),
    newVersions: count((step) => step.hasNewVersion),
  }
}

export function mostAdvancedScan(
  first: Scan | undefined,
  second: Scan | undefined,
): Scan | undefined {
  if (!first || !second) return first ?? second
  if (first.id !== second.id) return first.id > second.id ? first : second
  if (first.finishedAt !== null) return first
  if (second.finishedAt !== null) return second

  return summarizeScan(first).finished > summarizeScan(second).finished ? first : second
}
