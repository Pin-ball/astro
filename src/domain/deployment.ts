export type DeploymentStatus = 'pending' | 'succeeded' | 'failed' | 'replaced'

export type Deployment = {
  readonly commit: string
  readonly status: DeploymentStatus
  readonly address: string | null
  readonly createdAt: Date
}

export type DeploymentWithUrl = Deployment & { readonly commitUrl: string }

export type DeployedEnvironment<Item extends Deployment = Deployment> = {
  readonly name: string
  readonly isProduction: boolean
  readonly latest: Item
  readonly online: Item | null
  readonly isTruncated: boolean
}

export type LiveEnvironment = Omit<DeployedEnvironment<DeploymentWithUrl>, 'isTruncated'>

export type RecordedDeployment = DeploymentWithUrl & {
  readonly environment: string
  readonly isProduction: boolean
}

export type UnreleasedCommit = {
  readonly commit: string
  readonly title: string | null
  readonly url: string
  readonly createdAt: Date
}

export type UnreleasedWork = {
  readonly count: number
  readonly comparisonUrl: string
  readonly commits: readonly UnreleasedCommit[]
}

export type DeployedRepository = {
  readonly lastCommit: string | null
  readonly environments: readonly LiveEnvironment[]
  readonly unreleased: UnreleasedWork | null
}

export type ProductionState =
  | { readonly kind: 'online'; readonly since: Date; readonly unreleasedCount: number }
  | { readonly kind: 'failed'; readonly since: Date }
  | { readonly kind: 'deploying' }
  | { readonly kind: 'unknown' }

export function isUpToDate(
  { isProduction, online }: LiveEnvironment,
  { lastCommit }: Pick<DeployedRepository, 'lastCommit'>,
): boolean {
  return isProduction && online !== null && online.commit === lastCommit
}

export function hasFailedOrPendingDeployment({ latest }: LiveEnvironment): boolean {
  return latest.status === 'failed' || latest.status === 'pending'
}

export function findProduction<Item extends Pick<DeployedEnvironment, 'isProduction' | 'online'>>(
  environments: readonly Item[],
): Item | null {
  const productions = environments.filter(({ isProduction }) => isProduction)

  return productions.find(({ online }) => online !== null) ?? productions[0] ?? null
}

export function groupDeployments(deployments: readonly RecordedDeployment[]): LiveEnvironment[] {
  const newestFirst = deployments.toSorted(
    (first, second) => second.createdAt.getTime() - first.createdAt.getTime(),
  )

  return [...Map.groupBy(newestFirst, ({ environment }) => environment)]
    .flatMap(([name, [latest, ...older]]): LiveEnvironment[] => {
      if (!latest) return []

      const online = [latest, ...older].find(({ status }) => status === 'succeeded') ?? null

      return [{ name, isProduction: latest.isProduction, latest, online }]
    })
    .toSorted((first, second) => Number(second.isProduction) - Number(first.isProduction))
}

export function describeProduction(
  repositories: readonly DeployedRepository[],
): ProductionState | null {
  for (const { environments, unreleased } of repositories) {
    const productions = environments.filter(({ isProduction }) => isProduction)
    if (productions.length === 0) continue

    const failure = productions.find(({ latest }) => latest.status === 'failed')
    if (failure) return { kind: 'failed', since: failure.latest.createdAt }
    if (productions.some(({ latest }) => latest.status === 'pending')) return { kind: 'deploying' }

    const online = findProduction(productions)?.online
    if (!online) return { kind: 'unknown' }

    return { kind: 'online', since: online.createdAt, unreleasedCount: unreleased?.count ?? 0 }
  }

  return null
}
