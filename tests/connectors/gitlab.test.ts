import { connectPlatforms } from '@src/connectors/registry'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Reply } from './answerRequests'
import { answerRequests } from './answerRequests'

const REPOSITORY = { externalId: '7', fullName: 'group/team/app', defaultBranch: 'feature/main' }
const CREATED_AT = '2026-12-01T10:00:00.000Z'
const NEXT_PAGE = { link: '<next>; rel="next", <first>; rel="first"' }
const PROJECT = {
  id: 7,
  path_with_namespace: 'group/team/app',
  default_branch: 'main',
  description: '',
  archived: false,
  last_activity_at: CREATED_AT,
}

const LAST_COMMIT = '/projects/7/repository/commits/feature%2Fmain'
const ENVIRONMENTS = '/projects/7/environments?states=available&per_page=100&page=1'
const NO_DEPLOYMENT: Reply = { body: [] }

function answer(replies: Readonly<Record<string, Reply>>) {
  return answerRequests('https://gitlab.com/api/v4', replies)
}

function newestOf(environment: string): string {
  return `/projects/7/deployments?environment=${environment}&sort=desc&order_by=id&per_page=10`
}

function onlineOf(environment: string): string {
  return `/projects/7/deployments?environment=${environment}&sort=desc&order_by=finished_at&status=success&per_page=1`
}

function deployment(sha: string, status: string) {
  return { sha, status, created_at: CREATED_AT }
}

function connect() {
  const code = connectPlatforms({ gitlab: 'gitlab-token' })[0]?.code
  if (!code) throw new Error('GitLab must read code')

  return code
}

afterEach(() => vi.unstubAllGlobals())

describe('GitLab connector', () => {
  it('compares two commits and links to them', async () => {
    const range = { from: 'old', to: 'new' }
    answer({
      '/projects/7/repository/compare?from=old&to=new': {
        body: { commits: [{ id: 'new', title: 'Fix the map', created_at: CREATED_AT }] },
      },
    })

    expect(await connect().compareCommits(REPOSITORY, range)).toEqual({
      count: 1,
      oldestFirst: [{ commit: 'new', title: 'Fix the map', createdAt: new Date(CREATED_AT) }],
    })
    expect(connect().commitUrl(REPOSITORY, 'new')).toBe(
      'https://gitlab.com/group/team/app/-/commit/new',
    )
    expect(connect().comparisonUrl(REPOSITORY, range)).toBe(
      'https://gitlab.com/group/team/app/-/compare/old...new',
    )
  })

  it('lists the projects of every page, without those it cannot read or about to be deleted', async () => {
    const list = '/projects?membership=true&min_access_level=20&per_page=100'
    const fetchMock = answer({
      [`${list}&page=1`]: {
        headers: NEXT_PAGE,
        body: [
          { ...PROJECT, forked_from_project: { id: 1 } },
          { ...PROJECT, id: 8, default_branch: undefined },
          { ...PROJECT, id: 9, marked_for_deletion_on: '2027-01-15' },
        ],
      },
      [`${list}&page=2`]: { body: [{ ...PROJECT, id: 10, archived: true }] },
    })

    expect(await connect().listRepositories()).toEqual([
      {
        externalId: '7',
        fullName: 'group/team/app',
        defaultBranch: 'main',
        description: null,
        address: null,
        isArchived: false,
        isFork: true,
        pushedAt: new Date(CREATED_AT),
      },
      expect.objectContaining({ externalId: '10', isArchived: true, isFork: false }),
    ])
    expect(fetchMock.mock.calls[0]?.[1].headers).toEqual({ 'PRIVATE-TOKEN': 'gitlab-token' })
  })

  it('reads a project by its identifier, whatever its name has become', async () => {
    answer({ '/projects/7': { body: { ...PROJECT, path_with_namespace: 'group/renamed' } } })

    const repository = await connect().refreshRepository(REPOSITORY)

    expect(repository).toMatchObject({ externalId: '7', fullName: 'group/renamed' })
    expect(connect().repositoryUrl(repository)).toBe('https://gitlab.com/group/renamed')
  })

  it('no longer finds a project about to be deleted', async () => {
    answer({ '/projects/7': { body: { ...PROJECT, marked_for_deletion_on: '2027-01-15' } } })

    await expect(connect().refreshRepository(REPOSITORY)).rejects.toMatchObject({
      failure: 'not-found',
    })
  })

  it('finds the last commit', async () => {
    answer({ [LAST_COMMIT]: { body: { id: 'abc' } } })

    expect(await connect().findLastCommit(REPOSITORY)).toBe('abc')
  })

  it('finds no commit in an empty repository', async () => {
    answer({ [LAST_COMMIT]: { status: 404 }, '/projects/7': { body: { empty_repo: true } } })

    expect(await connect().findLastCommit(REPOSITORY)).toBeNull()
  })

  it('does not take a commit GitLab failed to read for an empty repository', async () => {
    answer({ [LAST_COMMIT]: { status: 404 }, '/projects/7': { body: { empty_repo: false } } })

    await expect(connect().findLastCommit(REPOSITORY)).rejects.toMatchObject({
      failure: 'unavailable',
    })
  })

  it('lists the files of every page, without folders, submodules or links', async () => {
    const tree = '/projects/7/repository/tree?ref=abc&recursive=true&pagination=none&per_page=100'
    answer({
      [`${tree}&page=1`]: {
        headers: NEXT_PAGE,
        body: [
          { path: 'web', type: 'tree', mode: '040000' },
          { path: 'web/package.json', type: 'blob', mode: '100644' },
        ],
      },
      [`${tree}&page=2`]: {
        body: [
          { path: '.env.example', type: 'blob', mode: '100644' },
          { path: 'linked.json', type: 'blob', mode: '120000' },
          { path: 'module', type: 'commit', mode: '160000' },
        ],
      },
    })

    expect(await connect().listFiles(REPOSITORY, 'abc')).toEqual({
      paths: ['web/package.json', '.env.example'],
      isTruncated: false,
    })
  })

  it('reads and links a file whose path needs encoding', async () => {
    const location = { commit: 'abc', path: 'my app/[id]/.env.example' }
    answer({
      '/projects/7/repository/files/my%20app%2F%5Bid%5D%2F.env.example/raw?ref=abc': {
        body: 'PORT=',
      },
    })

    expect(await connect().readFile(REPOSITORY, location)).toBe('PORT=')
    expect(connect().fileUrl(REPOSITORY, location, 3)).toBe(
      'https://gitlab.com/group/team/app/-/blob/abc/my%20app/%5Bid%5D/.env.example#L3',
    )
  })

  it('finds the online version behind skipped and failed deployments, production first', async () => {
    const review = { name: 'review', tier: 'development', external_url: 'http://review.example' }
    const live = { name: 'live', tier: 'production', external_url: 'https://app.example' }
    answer({
      [ENVIRONMENTS]: { body: [review, live] },
      [newestOf('live')]: {
        body: [deployment('skipped', 'skipped'), deployment('broken', 'failed')],
      },
      [onlineOf('live')]: { body: [deployment('online', 'success')] },
      [newestOf('review')]: { body: [deployment('waiting', 'created')] },
      [onlineOf('review')]: NO_DEPLOYMENT,
    })

    expect(await connect().listEnvironments(REPOSITORY)).toEqual([
      {
        name: 'live',
        isProduction: true,
        latest: expect.objectContaining({ commit: 'broken', status: 'failed' }),
        online: {
          commit: 'online',
          status: 'succeeded',
          address: 'https://app.example',
          createdAt: new Date(CREATED_AT),
        },
        isTruncated: false,
      },
      {
        name: 'review',
        isProduction: false,
        latest: expect.objectContaining({ status: 'pending', address: null }),
        online: null,
        isTruncated: false,
      },
    ])
  })

  it('keeps the online version when the newest pipelines never deployed', async () => {
    const live = { name: 'live', tier: 'production', external_url: null }
    const never = { name: 'never', tier: 'other', external_url: null }
    const skipped = { body: Array.from({ length: 10 }, () => deployment('skipped', 'skipped')) }
    answer({
      [ENVIRONMENTS]: { body: [live, never] },
      [newestOf('live')]: skipped,
      [onlineOf('live')]: { body: [deployment('online', 'success')] },
      [newestOf('never')]: skipped,
      [onlineOf('never')]: NO_DEPLOYMENT,
    })

    expect(await connect().listEnvironments(REPOSITORY)).toMatchObject([
      { name: 'live', latest: { commit: 'online' }, online: { commit: 'online' } },
    ])
  })

  it('keeps one successful deployment when two of them overlapped', async () => {
    answer({
      [ENVIRONMENTS]: { body: [{ name: 'live', tier: 'production', external_url: null }] },
      [newestOf('live')]: {
        body: [deployment('second', 'success'), deployment('first', 'success')],
      },
      [onlineOf('live')]: { body: [deployment('first', 'success')] },
    })

    expect(await connect().listEnvironments(REPOSITORY)).toMatchObject([
      { latest: { commit: 'first' }, online: { commit: 'first' } },
    ])
  })

  it('has no environment when the project turned them off', async () => {
    answer({
      [ENVIRONMENTS]: { status: 403 },
      '/projects/7': {
        body: {
          repository_access_level: 'enabled',
          builds_access_level: 'disabled',
          environments_access_level: 'enabled',
        },
      },
    })

    expect(await connect().listEnvironments(REPOSITORY)).toEqual([])
  })

  it('fails when the token lacks the right to read environments', async () => {
    answer({
      [ENVIRONMENTS]: { status: 403 },
      '/projects/7': {
        body: {
          repository_access_level: 'enabled',
          builds_access_level: 'private',
          environments_access_level: 'enabled',
        },
      },
    })

    await expect(connect().listEnvironments(REPOSITORY)).rejects.toMatchObject({
      failure: 'forbidden',
    })
  })
})
