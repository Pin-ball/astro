import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Comparison, Connector, RemoteRepository } from '@src/connectors/contract'
import type { DeployedEnvironment } from '@src/domain/deployment'

export type FakeRepository = RemoteRepository & {
  commit: string | null
  files: Record<string, string>
  environments: DeployedEnvironment[]
  comparison: Comparison | null
  isTruncated: boolean
  isBroken: boolean
}

export function fakeRepository(values: Partial<FakeRepository> = {}): FakeRepository {
  return {
    externalId: '1',
    fullName: 'owner/app',
    defaultBranch: 'main',
    description: null,
    address: null,
    isArchived: false,
    isFork: false,
    pushedAt: null,
    commit: 'first',
    files: {},
    environments: [],
    comparison: { count: 0, oldestFirst: [] },
    isTruncated: false,
    isBroken: false,
    ...values,
  }
}

export function createFakePlatform(repositories: readonly FakeRepository[]): Connector {
  function find({ externalId }: { readonly externalId: string }): FakeRepository {
    const repository = repositories.find((candidate) => candidate.externalId === externalId)
    if (!repository || repository.isBroken) throw new ConnectorError('unavailable')

    return repository
  }

  return {
    catalogKey: 'gitlab',
    code: {
      listRepositories: async () => [...repositories],
      refreshRepository: async (repository) => find(repository),
      findLastCommit: async (repository) => find(repository).commit,
      listFiles: async (repository) => {
        const { files, isTruncated } = find(repository)
        return { paths: Object.keys(files), isTruncated }
      },
      readFile: async (repository, { path }) => find(repository).files[path] ?? '',
      repositoryUrl: ({ fullName }) => `https://code.example/${fullName}`,
      fileUrl: ({ fullName }, { commit, path }, line) =>
        `https://code.example/${fullName}/${commit}/${path}#${line}`,
      commitUrl: ({ fullName }, commit) => `https://code.example/${fullName}/commit/${commit}`,
      comparisonUrl: ({ fullName }, { from, to }) =>
        `https://code.example/${fullName}/compare/${from}...${to}`,
      compareCommits: async (repository) => {
        const { comparison } = find(repository)
        if (!comparison) throw new ConnectorError('not-found')

        return comparison
      },
      listEnvironments: async (repository) => find(repository).environments,
    },
  }
}
