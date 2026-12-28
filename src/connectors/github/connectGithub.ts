import { ConnectorError } from '../ConnectorError'
import type { Connector, RemoteRepository, RepositoryReference } from '../contract'
import { requestJson, requestPages, requestText } from '../request'
import { readEnvironments } from './readEnvironments'
import { COMMIT, REPOSITORIES, TREE } from './schemas'

const API_URL = 'https://api.github.com'
const SITE_URL = 'https://github.com'
const RAW_CONTENT = 'application/vnd.github.raw+json'
const EMPTY_REPOSITORY_STATUS = 409
const SYMLINK_MODE = '120000'

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
}

function repositoryUrl({ fullName }: RepositoryReference, path: string): URL {
  return new URL(`${API_URL}/repos/${encodePath(fullName)}/${path}`)
}

export function connectGithub(token: string): Connector {
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }

  return {
    catalogKey: 'github',
    code: {
      listRepositories: async () => {
        const url = new URL(`${API_URL}/user/repos?per_page=100&sort=pushed`)
        const repositories: RemoteRepository[] = []
        for await (const page of requestPages(url, headers, REPOSITORIES)) {
          repositories.push(
            ...page.map((repository) => ({
              externalId: String(repository.id),
              fullName: repository.full_name,
              defaultBranch: repository.default_branch,
              description: repository.description || null,
              address: repository.homepage || null,
              isArchived: repository.archived,
              isFork: repository.fork,
              pushedAt: repository.pushed_at,
            })),
          )
        }

        return repositories
      },

      findLastCommit: async (repository) => {
        const branch = encodeURIComponent(repository.defaultBranch)

        try {
          const commit = await requestJson(
            repositoryUrl(repository, `commits/${branch}`),
            headers,
            COMMIT,
          )

          return commit.sha
        } catch (error) {
          if (error instanceof ConnectorError && error.status === EMPTY_REPOSITORY_STATUS) {
            return null
          }

          throw error
        }
      },

      listFiles: async (repository, commit) => {
        const url = repositoryUrl(repository, `git/trees/${commit}?recursive=1`)
        const { tree, truncated } = await requestJson(url, headers, TREE)
        const files = tree.filter(({ type, mode }) => type === 'blob' && mode !== SYMLINK_MODE)

        return { paths: files.map(({ path }) => path), isTruncated: truncated }
      },

      readFile: (repository, { commit, path }) =>
        requestText(repositoryUrl(repository, `contents/${encodePath(path)}?ref=${commit}`), {
          ...headers,
          Accept: RAW_CONTENT,
        }),

      fileUrl: ({ fullName }, { commit, path }, line) => {
        const url = `${SITE_URL}/${encodePath(fullName)}/blob/${commit}/${encodePath(path)}`
        return line === null ? url : `${url}#L${line}`
      },

      listEnvironments: (repository) =>
        readEnvironments(repositoryUrl(repository, 'deployments'), headers),
    },
  }
}
