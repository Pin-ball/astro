import { needsWelcome } from '@src/app/loaders'
import { readProjects } from '@src/db/projects'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { readTrackedRepositories } from '@src/db/repositories'
import type { Project } from '@src/domain/project'
import type { ProjectKind } from '@src/domain/projectLook'
import { resolveField } from '@src/domain/resolveField'
import { beforeEach, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@src/access/requireOwner', () => ({ requireOwner: () => Promise.resolve() }))
vi.mock('@src/db/server', () => ({ database: {} }))
vi.mock('@src/db/projects')
vi.mock('@src/db/readDatabaseStatus')
vi.mock('@src/db/repositories')
vi.mock('@src/scan/server', () => ({ connectors: [] }))

const PROJECT: Project = {
  id: 'project',
  name: 'project',
  state: 'active',
  kind: resolveField<ProjectKind>(null, null),
  color: 'blue',
  description: resolveField<string>(null, null),
  address: resolveField<string>(null, null),
  repositories: [],
  links: [],
  questions: [],
}
const REPOSITORY = {
  id: 'id',
  platform: 'github',
  externalId: '1',
  fullName: 'owner/one',
  isCiUnread: false,
}

beforeEach(() => {
  vi.mocked(readDatabaseStatus).mockResolvedValue({ state: 'ready' })
  vi.mocked(readProjects).mockResolvedValue([])
  vi.mocked(readTrackedRepositories).mockResolvedValue([])
})

it('welcomes an owner without any project or tracked repository', async () => {
  expect(await needsWelcome()).toBe(true)
})

it('stays away once a project was added by hand', async () => {
  vi.mocked(readProjects).mockResolvedValue([PROJECT])

  expect(await needsWelcome()).toBe(false)
})

it('stays away once a repository is tracked', async () => {
  vi.mocked(readTrackedRepositories).mockResolvedValue([REPOSITORY])

  expect(await needsWelcome()).toBe(false)
})

it('leaves an unavailable database to the page that explains it', async () => {
  vi.mocked(readDatabaseStatus).mockResolvedValue({ state: 'unconfigured' })

  expect(await needsWelcome()).toBe(false)
})
