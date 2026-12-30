import { inspect } from 'node:util'
import { connectPlatforms } from '@src/connectors/registry'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Reply } from './answerRequests'
import { answerRequests } from './answerRequests'

const TOKEN = 'github-token'
const REPOSITORY = { externalId: '7', fullName: 'owner/app', defaultBranch: 'feature/main' }
const API = 'https://api.github.com'
const CREATED_AT = '2026-12-01T10:00:00Z'

function answer(replies: Readonly<Record<string, Reply>>) {
  return answerRequests(API, replies)
}

function connect(token = TOKEN) {
  const code = connectPlatforms({ github: token })[0]?.code
  if (!code) throw new Error('GitHub must read code')

  return code
}

afterEach(() => vi.unstubAllGlobals())

describe('GitHub connector', () => {
  it('lists the repositories of every page', async () => {
    const repository = {
      id: 7,
      full_name: 'owner/app',
      default_branch: 'main',
      description: null,
      homepage: '',
      archived: false,
      fork: true,
      pushed_at: CREATED_AT,
    }
    const fetchMock = answer({
      '/user/repos?per_page=100&sort=pushed&page=1': {
        headers: { link: `<${API}/user/repos?page=2>; rel="next"` },
        body: [repository],
      },
      '/user/repos?per_page=100&sort=pushed&page=2': { body: [{ ...repository, id: 8 }] },
    })

    const repositories = await connect().listRepositories()

    expect(repositories.map(({ externalId }) => externalId)).toEqual(['7', '8'])
    expect(repositories[0]).toEqual({
      externalId: '7',
      fullName: 'owner/app',
      defaultBranch: 'main',
      description: null,
      address: null,
      isArchived: false,
      isFork: true,
      pushedAt: new Date(CREATED_AT),
    })
    expect(fetchMock.mock.calls[0]?.[1].headers).toMatchObject({
      Authorization: `Bearer ${TOKEN}`,
    })
  })

  it('reads a repository by its identifier, whatever its name has become', async () => {
    const renamed = {
      id: 7,
      full_name: 'owner/renamed',
      default_branch: 'main',
      description: 'App',
      homepage: null,
      archived: false,
      fork: false,
      pushed_at: null,
    }
    answer({ '/repositories/7': { body: renamed } })

    const repository = await connect().refreshRepository(REPOSITORY)

    expect(repository).toMatchObject({ externalId: '7', fullName: 'owner/renamed' })
    expect(connect().repositoryUrl(repository)).toBe('https://github.com/owner/renamed')
  })

  it('compares two commits and links to them', async () => {
    const range = { from: 'old', to: 'new' }
    answer({
      '/repos/owner/app/compare/old...new': {
        body: {
          ahead_by: 300,
          commits: [
            {
              sha: 'new',
              commit: { message: 'Fix the map\n\nDetails', committer: { date: CREATED_AT } },
            },
          ],
        },
      },
    })

    expect(await connect().compareCommits(REPOSITORY, range)).toEqual({
      count: 300,
      oldestFirst: [{ commit: 'new', title: 'Fix the map', createdAt: new Date(CREATED_AT) }],
    })
    expect(connect().commitUrl(REPOSITORY, 'new')).toBe('https://github.com/owner/app/commit/new')
    expect(connect().comparisonUrl(REPOSITORY, range)).toBe(
      'https://github.com/owner/app/compare/old...new',
    )
  })

  it.each([
    [{ body: { sha: 'abc' } }, 'abc'],
    [{ status: 409, body: { message: 'Git Repository is empty.' } }, null],
  ])('finds the last commit, none in an empty repository: %j', async (reply, commit) => {
    answer({ '/repos/owner/app/commits/feature%2Fmain': reply })

    expect(await connect().findLastCommit(REPOSITORY)).toBe(commit)
  })

  it('lists files only, without folders, submodules or links', async () => {
    answer({
      '/repos/owner/app/git/trees/abc?recursive=1': {
        body: {
          truncated: true,
          tree: [
            { path: 'web', type: 'tree', mode: '040000' },
            { path: 'web/package.json', type: 'blob', mode: '100644' },
            { path: 'linked.json', type: 'blob', mode: '120000' },
            { path: 'module', type: 'commit', mode: '160000' },
          ],
        },
      },
    })

    expect(await connect().listFiles(REPOSITORY, 'abc')).toEqual({
      paths: ['web/package.json'],
      isTruncated: true,
    })
  })

  it('reads and links a file whose path needs encoding', async () => {
    const location = { commit: 'abc', path: 'my app/[id]/.env.example' }
    answer({
      '/repos/owner/app/contents/my%20app/%5Bid%5D/.env.example?ref=abc': { body: 'PORT=' },
    })

    expect(await connect().readFile(REPOSITORY, location)).toBe('PORT=')
    expect(connect().fileUrl(REPOSITORY, location, 3)).toBe(
      'https://github.com/owner/app/blob/abc/my%20app/%5Bid%5D/.env.example#L3',
    )
  })

  it('finds the online version behind previews and a failed deployment', async () => {
    const preview = { id: 4, sha: 'preview', environment: 'Preview', created_at: CREATED_AT }
    const production = { environment: 'Production', created_at: CREATED_AT }
    const broken = { ...production, id: 3, sha: 'broken' }
    answer({
      '/repos/owner/app/deployments?per_page=100&page=1': {
        headers: { link: '<next>; rel="next"' },
        body: [preview, broken],
      },
      '/repos/owner/app/deployments?environment=Production&per_page=10': {
        body: [
          broken,
          { ...production, id: 2, sha: 'online' },
          { ...production, id: 1, sha: 'old' },
        ],
      },
      '/repos/owner/app/deployments?environment=Preview&per_page=10': { body: [preview] },
      '/repos/owner/app/deployments/4/statuses?per_page=1': { body: [{ state: 'waiting' }] },
      '/repos/owner/app/deployments/3/statuses?per_page=1': {
        body: [{ state: 'failure', environment_url: 'http://app.example' }],
      },
      '/repos/owner/app/deployments/2/statuses?per_page=1': {
        body: [{ state: 'success', environment_url: 'https://app.example' }],
      },
    })

    expect(await connect().listEnvironments(REPOSITORY)).toMatchObject([
      {
        name: 'Production',
        isProduction: true,
        latest: { commit: 'broken', status: 'failed', address: null },
        online: { commit: 'online', status: 'succeeded', address: 'https://app.example' },
        isTruncated: false,
      },
      {
        name: 'Preview',
        isProduction: false,
        latest: { status: 'pending' },
        online: null,
        isTruncated: false,
      },
    ])
  })

  it('says when it stopped before finding an online version', async () => {
    const failures = Array.from({ length: 10 }, (_, id) => ({
      id,
      sha: `failed-${id}`,
      environment: 'Production',
      created_at: CREATED_AT,
    }))
    answer({
      '/repos/owner/app/deployments?per_page=100&page=1': { body: failures },
      '/repos/owner/app/deployments?environment=Production&per_page=10': { body: failures },
      ...Object.fromEntries(
        failures.map(({ id }) => [
          `/repos/owner/app/deployments/${id}/statuses?per_page=1`,
          { body: [{ state: 'failure' }] },
        ]),
      ),
    })

    expect(await connect().listEnvironments(REPOSITORY)).toMatchObject([
      { latest: { commit: 'failed-0' }, online: null, isTruncated: true },
    ])
  })

  it('looks for production behind pages of previews', async () => {
    const preview = { id: 2, sha: 'abc', environment: 'Preview', created_at: CREATED_AT }
    const live = { ...preview, id: 1, environment: 'live', production_environment: true }
    answer({
      '/repos/owner/app/deployments?per_page=100&page=1': {
        headers: { link: '<next>; rel="next"' },
        body: [preview],
      },
      '/repos/owner/app/deployments?per_page=100&page=2': {
        headers: { link: '<next>; rel="next"' },
        body: [live],
      },
      '/repos/owner/app/deployments?environment=live&per_page=10': { body: [live] },
      '/repos/owner/app/deployments?environment=Preview&per_page=10': { body: [preview] },
      '/repos/owner/app/deployments/1/statuses?per_page=1': { body: [{ state: 'success' }] },
      '/repos/owner/app/deployments/2/statuses?per_page=1': { body: [] },
    })

    const environments = await connect().listEnvironments(REPOSITORY)

    expect(environments.map(({ name }) => name)).toEqual(['live', 'Preview'])
  })

  describe('failed workflows', () => {
    const WORKFLOWS = '/repos/owner/app/actions/workflows?per_page=100'
    const RUNS =
      '/repos/owner/app/actions/runs?branch=feature%2Fmain&exclude_pull_requests=true&per_page=100'

    function run(workflow_id: number, day: number, conclusion: string | null, event = 'push') {
      return {
        workflow_id,
        event,
        conclusion,
        html_url: `https://github.com/runs/${workflow_id}-${day}`,
        created_at: `2026-12-0${day}T10:00:00Z`,
      }
    }

    function workflow(id: number, state = 'active') {
      return { id, name: `Workflow ${id}`, path: `.github/workflows/${id}.yml`, state }
    }

    it('keeps the last verdict of each active workflow', async () => {
      const workflows = [workflow(1), workflow(2), workflow(3), workflow(4, 'disabled_manually')]
      const workflow_runs = [
        run(1, 5, null),
        run(1, 4, 'cancelled'),
        run(1, 2, 'success'),
        run(1, 3, 'failure'),
        run(2, 3, 'success'),
        run(2, 2, 'failure'),
        run(3, 3, 'failure', 'pull_request'),
        run(3, 2, 'success'),
        run(4, 3, 'failure'),
        run(9, 3, 'failure'),
      ]
      answer({ [WORKFLOWS]: { body: { workflows } }, [RUNS]: { body: { workflow_runs } } })

      expect(await connect().listFailedWorkflows?.(REPOSITORY)).toEqual([
        {
          path: '.github/workflows/1.yml',
          name: 'Workflow 1',
          url: 'https://github.com/runs/1-3',
          failedAt: new Date('2026-12-03T10:00:00Z'),
        },
      ])
    })

    it('looks further for a workflow missing from the latest runs', async () => {
      const latestRuns = Array.from({ length: 100 }, () => run(1, 5, 'success'))
      answer({
        [WORKFLOWS]: { body: { workflows: [workflow(1), workflow(2)] } },
        [RUNS]: { body: { workflow_runs: latestRuns } },
        [RUNS.replace('/runs', '/workflows/2/runs')]: {
          body: { workflow_runs: [run(2, 1, 'failure')] },
        },
      })

      expect(await connect().listFailedWorkflows?.(REPOSITORY)).toMatchObject([
        { name: 'Workflow 2', url: 'https://github.com/runs/2-1' },
      ])
    })

    it('says they are not read without the permission', async () => {
      answer({ [WORKFLOWS]: { status: 403 }, [RUNS]: { status: 403 } })

      expect(await connect().listFailedWorkflows?.(REPOSITORY)).toBeNull()
    })
  })

  it.each([
    ['2027-11-29 23:00:00 UTC', new Date('2027-11-29T23:00:00Z')],
    ['2027-11-29 23:00:00 +0100', new Date('2027-11-29T22:00:00Z')],
    [null, null],
  ])('reads when the token expires: %s', async (text, expiresAt) => {
    const headers: Record<string, string> = text
      ? { 'github-authentication-token-expiration': text }
      : {}
    answer({ '/rate_limit': { headers, body: {} } })

    expect(await connectPlatforms({ github: TOKEN })[0]?.findTokenExpiry?.()).toEqual(expiresAt)
  })

  it.each([
    ['unauthorized', { status: 401 }],
    ['forbidden', { status: 403, headers: { 'x-ratelimit-remaining': '12' } }],
    ['rate-limited', { status: 403, headers: { 'x-ratelimit-remaining': '0' } }],
    ['rate-limited', { status: 403, headers: { 'retry-after': '60' } }],
    ['rate-limited', { status: 429 }],
    ['not-found', { status: 404 }],
    ['unavailable', { status: 502 }],
    ['unexpected-response', { body: 'not json' }],
    ['unexpected-response', { body: { sha: 7 } }],
  ])('fails as %s on %j, without quoting the answer or the token', async (failure, reply) => {
    answer({ '/repos/owner/app/commits/feature%2Fmain': { body: { leak: 'answer' }, ...reply } })

    const error = await connect()
      .findLastCommit(REPOSITORY)
      .catch((reason: unknown) => reason)

    expect(error).toMatchObject({ name: 'ConnectorError', failure })
    expect(inspect(error)).not.toMatch(/answer|not json|github-token/)
  })

  it('fails as unauthorized on a malformed token, without sending or quoting it', async () => {
    const fetchMock = answer({})

    const error = await connect('broken\ntoken')
      .listRepositories()
      .catch((reason: unknown) => reason)

    expect(error).toMatchObject({ failure: 'unauthorized' })
    expect(inspect(error)).not.toContain('broken')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fails as unavailable when GitHub cannot be reached', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('fetch failed')))

    await expect(connect().listRepositories()).rejects.toMatchObject({ failure: 'unavailable' })
  })
})
