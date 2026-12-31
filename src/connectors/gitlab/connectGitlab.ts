import { ConnectorError } from '@src/connectors/ConnectorError'
import type { Connector, RemoteRepository } from '@src/connectors/contract'
import { encodePath, listFilePaths } from '@src/connectors/repositoryPaths'
import type { RequestAccess } from '@src/connectors/request'
import { requestJson, requestPages, requestText } from '@src/connectors/request'
import { TREE_ENTRIES } from '@src/connectors/schemas'
import { testAccess } from '@src/connectors/testAccess'
import type { RepositoryReference } from '@src/domain/repositoryReading'
import { readEnvironments } from './readEnvironments'
import type { GitlabProject } from './schemas'
import { COMMIT, COMPARISON, PROJECT, PROJECT_CONTENT, PROJECTS } from './schemas'

const API_URL = 'https://gitlab.com/api/v4'
const SITE_URL = 'https://gitlab.com'
const REPORTER_LEVEL = 20

function apiUrl({ externalId }: Pick<RepositoryReference, 'externalId'>, path = ''): URL {
  return new URL(`${API_URL}/projects/${encodeURIComponent(externalId)}${path}`)
}

function toRemoteRepository(project: GitlabProject): RemoteRepository | null {
  if (project.default_branch === undefined || project.marked_for_deletion_on) return null

  return {
    externalId: String(project.id),
    fullName: project.path_with_namespace,
    defaultBranch: project.default_branch,
    description: project.description || null,
    address: null,
    isArchived: project.archived,
    isFork: Boolean(project.forked_from_project),
    pushedAt: project.last_activity_at,
  }
}

export function connectGitlab(token: string): Connector {
  const access: RequestAccess = { headers: { 'PRIVATE-TOKEN': token } }

  return {
    catalogKey: 'gitlab',
    testAccess: async () => [
      await testAccess(`${API_URL}/projects?membership=true&per_page=1`, access),
    ],
    code: {
      listRepositories: async () => {
        const url = new URL(
          `${API_URL}/projects?membership=true&min_access_level=${REPORTER_LEVEL}&per_page=100`,
        )
        const repositories: RemoteRepository[] = []
        for await (const page of requestPages(url, access, PROJECTS)) {
          repositories.push(...page.flatMap((project) => toRemoteRepository(project) ?? []))
        }

        return repositories
      },

      refreshRepository: async (repository) => {
        const current = toRemoteRepository(await requestJson(apiUrl(repository), access, PROJECT))
        if (!current) throw new ConnectorError('not-found')

        return current
      },

      findLastCommit: async (repository) => {
        const branch = encodeURIComponent(repository.defaultBranch)

        try {
          const url = apiUrl(repository, `/repository/commits/${branch}`)
          const commit = await requestJson(url, access, COMMIT)

          return commit.id
        } catch (error) {
          const isMissing = error instanceof ConnectorError && error.failure === 'not-found'
          if (!isMissing) throw error

          const { empty_repo } = await requestJson(apiUrl(repository), access, PROJECT_CONTENT)
          if (!empty_repo) throw new ConnectorError('unavailable')

          return null
        }
      },

      listFiles: async (repository, commit) => {
        const url = apiUrl(
          repository,
          `/repository/tree?ref=${commit}&recursive=true&pagination=none&per_page=100`,
        )
        const pages: string[][] = []
        for await (const entries of requestPages(url, access, TREE_ENTRIES)) {
          pages.push(listFilePaths(entries))
        }

        return { paths: pages.flat(), isTruncated: false }
      },

      readFile: (repository, { commit, path }) => {
        const file = encodeURIComponent(path)

        return requestText(
          apiUrl(repository, `/repository/files/${file}/raw?ref=${commit}`),
          access,
        )
      },

      repositoryUrl: ({ fullName }) => `${SITE_URL}/${encodePath(fullName)}`,

      fileUrl: ({ fullName }, { commit, path }, line) => {
        const url = `${SITE_URL}/${encodePath(fullName)}/-/blob/${commit}/${encodePath(path)}`
        return line === null ? url : `${url}#L${line}`
      },

      commitUrl: ({ fullName }, commit) => `${SITE_URL}/${encodePath(fullName)}/-/commit/${commit}`,

      comparisonUrl: ({ fullName }, { from, to }) =>
        `${SITE_URL}/${encodePath(fullName)}/-/compare/${from}...${to}`,

      compareCommits: async (repository, { from, to }) => {
        const url = apiUrl(repository, `/repository/compare?from=${from}&to=${to}`)
        const { commits } = await requestJson(url, access, COMPARISON)

        return {
          count: commits.length,
          oldestFirst: commits.map(({ id, title, created_at }) => ({
            commit: id,
            title,
            createdAt: created_at,
          })),
        }
      },

      listEnvironments: (repository) => readEnvironments(apiUrl(repository), access),
    },
  }
}
