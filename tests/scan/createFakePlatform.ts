import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Comparison, Connector, RemoteRepository } from '@src/connectors/contract'
import type { DeployedEnvironment, Deployment } from '@src/domain/deployment'
import type { FailedWorkflow } from '@src/domain/repositoryHealth'

export type FakeRepository = RemoteRepository & {
  commit: string | null
  files: Record<string, string>
  onlineFiles: Record<string, string> | null
  environments: DeployedEnvironment[]
  comparison: Comparison | null
  failedWorkflows: FailedWorkflow[] | null
  isTruncated: boolean
  isBroken: boolean
}

export const DEPLOYMENT: Deployment = {
  commit: 'online',
  status: 'succeeded',
  url: 'https://app-1a2b.vercel.app',
  createdAt: new Date('2026-12-01T10:00:00Z'),
}

export const PRODUCTION: DeployedEnvironment = {
  name: 'Production',
  isProduction: true,
  latest: DEPLOYMENT,
  online: DEPLOYMENT,
  isTruncated: false,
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
    onlineFiles: null,
    environments: [],
    comparison: { count: 0, oldestFirst: [] },
    failedWorkflows: null,
    isTruncated: false,
    isBroken: false,
    ...values,
  }
}

function filesAt({ commit, files, onlineFiles }: FakeRepository, readCommit: string) {
  if (readCommit === commit) return files
  if (!onlineFiles) throw new ConnectorError('not-found')

  return onlineFiles
}

export function createFakePlatform(
  repositories: readonly FakeRepository[],
  tokenExpiry: Date | null | ConnectorError = null,
): Connector {
  function find({ externalId }: { readonly externalId: string }): FakeRepository {
    const repository = repositories.find((candidate) => candidate.externalId === externalId)
    if (!repository || repository.isBroken) throw new ConnectorError('unavailable')

    return repository
  }

  return {
    catalogKey: 'gitlab',
    testAccess: async () => [{ name: null, failure: null }],
    code: {
      listRepositories: async () => [...repositories],
      refreshRepository: async (repository) => find(repository),
      findLastCommit: async (repository) => find(repository).commit,
      listFiles: async (repository, commit) => {
        const found = find(repository)
        return { paths: Object.keys(filesAt(found, commit)), isTruncated: found.isTruncated }
      },
      readFile: async (repository, { commit, path }) =>
        filesAt(find(repository), commit)[path] ?? '',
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
      listFailedWorkflows: async (repository) => find(repository).failedWorkflows,
    },
    findTokenExpiry: async () => {
      if (tokenExpiry instanceof ConnectorError) throw tokenExpiry

      return tokenExpiry
    },
  }
}
