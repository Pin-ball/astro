import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector, RemoteRepository } from '@src/connectors/contract'
import { encodePath, listFilePaths } from '@src/connectors/repositoryPaths'
import type { RequestAccess } from '@src/connectors/request'
import { requestHeader, requestJson, requestPages, requestText } from '@src/connectors/request'
import { testAccess } from '@src/connectors/testAccess'
import type { RepositoryReference } from '@src/domain/repositoryReading'
import { readEnvironments } from './readEnvironments'
import { readFailedWorkflows } from './readFailedWorkflows'
import type { GithubRepository } from './schemas'
import { COMMIT, COMPARISON, REPOSITORIES, REPOSITORY, TREE } from './schemas'

const API_URL = 'https://api.github.com'
const SITE_URL = 'https://github.com'
const RAW_CONTENT = 'application/vnd.github.raw+json'
const EXPIRY_HEADER = 'github-authentication-token-expiration'
const EMPTY_REPOSITORY_STATUS = 409

function apiUrl({ fullName }: RepositoryReference, path: string): URL {
  return new URL(`${API_URL}/repos/${encodePath(fullName)}${path}`)
}

function toRemoteRepository(repository: GithubRepository): RemoteRepository {
  return {
    externalId: String(repository.id),
    fullName: repository.full_name,
    defaultBranch: repository.default_branch,
    description: repository.description || null,
    address: repository.homepage || null,
    isArchived: repository.archived,
    isFork: repository.fork,
    pushedAt: repository.pushed_at,
  }
}

function isRateLimited({ status, headers }: Response): boolean {
  return (
    status === 403 && (headers.has('retry-after') || headers.get('x-ratelimit-remaining') === '0')
  )
}

export function connectGithub(token: string): Connector {
  const access: RequestAccess = {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
    isRateLimited,
  }

  return {
    catalogKey: 'github',
    testAccess: async () => [await testAccess(`${API_URL}/user/repos?per_page=1`, access)],
    code: {
      listRepositories: async () => {
        const url = new URL(`${API_URL}/user/repos?per_page=100&sort=pushed`)
        const repositories: RemoteRepository[] = []
        for await (const page of requestPages(url, access, REPOSITORIES)) {
          repositories.push(...page.map(toRemoteRepository))
        }

        return repositories
      },

      refreshRepository: async ({ externalId }) => {
        const url = new URL(`${API_URL}/repositories/${encodeURIComponent(externalId)}`)

        return toRemoteRepository(await requestJson(url, access, REPOSITORY))
      },

      findLastCommit: async (repository) => {
        const branch = encodeURIComponent(repository.defaultBranch)

        try {
          const commit = await requestJson(apiUrl(repository, `/commits/${branch}`), access, COMMIT)

          return commit.sha
        } catch (error) {
          if (error instanceof ConnectorError && error.status === EMPTY_REPOSITORY_STATUS) {
            return null
          }

          throw error
        }
      },

      listFiles: async (repository, commit) => {
        const url = apiUrl(repository, `/git/trees/${commit}?recursive=1`)
        const { tree, truncated } = await requestJson(url, access, TREE)

        return { paths: listFilePaths(tree), isTruncated: truncated }
      },

      readFile: (repository, { commit, path }) =>
        requestText(apiUrl(repository, `/contents/${encodePath(path)}?ref=${commit}`), {
          ...access,
          headers: { ...access.headers, Accept: RAW_CONTENT },
        }),

      repositoryUrl: ({ fullName }) => `${SITE_URL}/${encodePath(fullName)}`,

      fileUrl: ({ fullName }, { commit, path }, line) => {
        const url = `${SITE_URL}/${encodePath(fullName)}/blob/${commit}/${encodePath(path)}`
        return line === null ? url : `${url}#L${line}`
      },

      commitUrl: ({ fullName }, commit) => `${SITE_URL}/${encodePath(fullName)}/commit/${commit}`,

      comparisonUrl: ({ fullName }, { from, to }) =>
        `${SITE_URL}/${encodePath(fullName)}/compare/${from}...${to}`,

      compareCommits: async (repository, { from, to }) => {
        const url = apiUrl(repository, `/compare/${from}...${to}`)
        const { ahead_by, commits } = await requestJson(url, access, COMPARISON)

        return {
          count: ahead_by,
          oldestFirst: commits.map(({ sha, commit: { message, committer } }) => ({
            commit: sha,
            title: message.split('\n')[0] ?? null,
            createdAt: committer.date,
          })),
        }
      },

      listEnvironments: (repository) =>
        readEnvironments(apiUrl(repository, '/deployments'), access),

      listFailedWorkflows: (repository) =>
        readFailedWorkflows(apiUrl(repository, '/actions'), access, repository.defaultBranch),
    },

    findTokenExpiry: async () => {
      const text = await requestHeader(new URL(`${API_URL}/rate_limit`), access, EXPIRY_HEADER)
      const expiresAt = new Date(text ?? '')

      return Number.isNaN(expiresAt.getTime()) ? null : expiresAt
    },
  }
}
