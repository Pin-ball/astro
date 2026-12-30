import type { RepositoryReference } from './repositoryReading'
import type { ConnectorFailure } from './scan'

export type OfferedRepository = Pick<RepositoryReference, 'externalId' | 'fullName'> & {
  readonly isArchived: boolean
  readonly isFork: boolean
  readonly pushedAt: Date | null
}

export type PlatformOffer = {
  readonly platform: string
  readonly failure: ConnectorFailure | null
  readonly canReadCi: boolean
  readonly repositories: readonly OfferedRepository[]
}

export type TrackedRepository = Pick<RepositoryReference, 'externalId' | 'fullName'> & {
  readonly id: string
  readonly platform: string
  readonly isCiUnread: boolean
}

export type RepositoryRow = OfferedRepository & {
  readonly key: string
  readonly platform: string
  readonly repositoryId: string | null
  readonly availability: 'offered' | 'gone' | 'unread'
  readonly isSuggested: boolean
  readonly isCiUnread: boolean
}

type PlatformFailure = {
  readonly platform: string
  readonly failure: ConnectorFailure
}

export type RepositoryOffer = {
  readonly rows: readonly RepositoryRow[]
  readonly failures: readonly PlatformFailure[]
  readonly hasToken: boolean
}

const RECENT_MS = 365 * 24 * 60 * 60 * 1000

function keyOf({ platform, externalId }: Pick<RepositoryRow, 'platform' | 'externalId'>): string {
  return `${platform}/${externalId}`
}

function isRecent({ pushedAt }: OfferedRepository, now: Date): boolean {
  return pushedAt !== null && now.getTime() - pushedAt.getTime() < RECENT_MS
}

function comparePushes(first: RepositoryRow, second: RepositoryRow): number {
  return (
    (second.pushedAt?.getTime() ?? 0) - (first.pushedAt?.getTime() ?? 0) ||
    first.fullName.localeCompare(second.fullName)
  )
}

export function listRepositoryRows(
  offers: readonly PlatformOffer[],
  trackedRepositories: readonly TrackedRepository[],
  now: Date,
): RepositoryRow[] {
  const trackedByKey = new Map(
    trackedRepositories.map((repository) => [keyOf(repository), repository]),
  )
  const offeredRows = offers.flatMap(({ platform, canReadCi, repositories }) =>
    repositories.map((repository): RepositoryRow => {
      const { externalId, fullName, isArchived, isFork, pushedAt } = repository
      const key = keyOf({ platform, externalId })
      const tracked = trackedByKey.get(key)

      return {
        key,
        platform,
        externalId,
        fullName,
        isArchived,
        isFork,
        pushedAt,
        repositoryId: tracked?.id ?? null,
        availability: 'offered',
        isSuggested: isRecent(repository, now) && !isArchived && !isFork,
        isCiUnread: canReadCi && tracked?.isCiUnread === true,
      }
    }),
  )
  const offeredKeys = new Set(offeredRows.map(({ key }) => key))
  const readPlatforms = new Set(
    offers.filter(({ failure }) => failure === null).map(({ platform }) => platform),
  )
  const otherRows = trackedRepositories
    .filter((repository) => !offeredKeys.has(keyOf(repository)))
    .map(
      (repository): RepositoryRow => ({
        key: keyOf(repository),
        platform: repository.platform,
        externalId: repository.externalId,
        fullName: repository.fullName,
        isArchived: false,
        isFork: false,
        pushedAt: null,
        repositoryId: repository.id,
        availability: readPlatforms.has(repository.platform) ? 'gone' : 'unread',
        isSuggested: false,
        isCiUnread: false,
      }),
    )

  return [...offeredRows, ...otherRows].toSorted(comparePushes)
}

export function listPlatformFailures(
  offers: readonly PlatformOffer[],
  trackedRepositories: readonly TrackedRepository[],
): PlatformFailure[] {
  const connectedPlatforms = new Set(offers.map(({ platform }) => platform))
  const trackedPlatforms = new Set(trackedRepositories.map(({ platform }) => platform))
  const lostPlatforms = [...trackedPlatforms].filter(
    (platform) => !connectedPlatforms.has(platform),
  )

  return [
    ...offers.flatMap(({ platform, failure }) => (failure ? [{ platform, failure }] : [])),
    ...lostPlatforms.map((platform): PlatformFailure => ({ platform, failure: 'unauthorized' })),
  ]
}

function isFirstChoice(rows: readonly RepositoryRow[]): boolean {
  return rows.every(({ repositoryId }) => repositoryId === null)
}

export function listChosenKeys(
  rows: readonly RepositoryRow[],
  decisions: ReadonlyMap<string, boolean> = new Map(),
): Set<string> {
  const isFirst = isFirstChoice(rows)
  const chosenRows = rows.filter((row) => {
    if (row.availability === 'gone') return false

    return decisions.get(row.key) ?? (isFirst ? row.isSuggested : row.repositoryId !== null)
  })

  return new Set(chosenRows.map(({ key }) => key))
}
