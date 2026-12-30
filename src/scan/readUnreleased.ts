import { ConnectorError } from '@src/connectors/ConnectorError'
import type { CodeReader, CommitRange, Comparison } from '@src/connectors/contract'
import type { DeployedEnvironment, UnreleasedWork } from '@src/domain/deployment'
import { findProduction } from '@src/domain/deployment'
import { detectedText } from '@src/domain/detectedText'
import type { RepositoryReference } from '@src/domain/repositoryReading'

const MAX_COMMITS = 5

async function compare(
  code: CodeReader,
  repository: RepositoryReference,
  range: CommitRange,
): Promise<Comparison | null> {
  if (range.from === range.to) return { count: 0, oldestFirst: [] }

  try {
    return await code.compareCommits(repository, range)
  } catch (error) {
    if (error instanceof ConnectorError && error.failure === 'not-found') return null

    throw error
  }
}

export async function readUnreleased(
  code: CodeReader,
  repository: RepositoryReference,
  lastCommit: string | null,
  environments: readonly DeployedEnvironment[],
): Promise<UnreleasedWork | null> {
  const production = findProduction(environments)
  if (lastCommit === null || !production?.online) return null

  const range = { from: production.online.commit, to: lastCommit }
  const comparison = await compare(code, repository, range)
  if (!comparison) return null

  const newestFirst = comparison.oldestFirst.toReversed()

  return {
    count: comparison.count,
    comparisonUrl: code.comparisonUrl(repository, range),
    commits: newestFirst.slice(0, MAX_COMMITS).map(({ commit, title, createdAt }) => ({
      commit,
      title: detectedText(title),
      url: code.commitUrl(repository, commit),
      createdAt,
    })),
  }
}
