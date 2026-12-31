import type { ProjectAction, RequiredAction } from '@src/domain/attention'
import { environmentOf, listActions, listProjectActions, projectsOf } from '@src/domain/attention'
import type { DeploymentStatus, LiveEnvironment } from '@src/domain/deployment'
import type { Project, ProjectRepository } from '@src/domain/project'
import type { ProjectState } from '@src/domain/projectState'
import { describe, expect, it } from 'vitest'
import { createLink, createProject } from './graph/graphFixtures'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T12:00:00Z')

function createEnvironment(status: DeploymentStatus, isProduction = true): LiveEnvironment {
  const latest = {
    commit: 'abc',
    commitUrl: 'https://code.example/abc',
    status,
    url: null,
    createdAt: NOW,
  }

  return { name: isProduction ? 'Production' : 'Preview', isProduction, latest, online: null }
}

function projectWith(
  repository: Partial<ProjectRepository>,
  state: ProjectState = 'active',
): Project {
  return createProject({
    name: 'app',
    state,
    repositories: [{ ...createRepository(), ...repository }],
  })
}

function describeActions(actions: readonly (ProjectAction | RequiredAction)[]): string[] {
  return actions.map(({ level, kind }) => `${level} ${kind}`)
}

function actionsOf(project: Project): string[] {
  return describeActions(listProjectActions(project, NOW))
}

describe('deadlines', () => {
  it.each([
    ['2027-01-29T12:00:00Z', ['high tokenExpiry']],
    ['2027-01-29T12:00:01Z', ['moderate tokenExpiry']],
    ['2027-02-28T12:00:00Z', ['moderate tokenExpiry']],
    ['2027-02-28T12:00:01Z', []],
  ])('of a token expiring on %s', (date, expected) => {
    const tokens = [{ platform: 'github', expiresAt: new Date(date) }]

    expect(describeActions(listActions([], tokens, NOW))).toEqual(expected)
  })
})

describe('deployments', () => {
  it.each<[DeploymentStatus, boolean, ProjectState, string[]]>([
    ['failed', true, 'active', ['critical failedDeployment']],
    ['failed', false, 'active', ['moderate failedDeployment']],
    ['failed', true, 'paused', ['high failedDeployment']],
    ['failed', true, 'archived', ['high failedDeployment']],
    ['succeeded', true, 'active', []],
    ['pending', true, 'active', []],
  ])('%s, production: %s, project %s', (status, isProduction, state, expected) => {
    const environments = [createEnvironment(status, isProduction)]

    expect(actionsOf(projectWith({ environments }, state))).toEqual(expected)
  })
})

it.each<[ProjectState, string]>([
  ['active', 'moderate failedWorkflow'],
  ['paused', 'low failedWorkflow'],
])('rates a failed workflow of a project %s: %s', (state, expected) => {
  const failedWorkflows = [{ path: 'ci.yml', name: 'CI', url: '', failedAt: NOW, detectedAt: NOW }]

  expect(actionsOf(projectWith({ failedWorkflows }, state))).toEqual([expected])
})

describe('inactivity', () => {
  it.each<[string, ProjectState, string[]]>([
    ['2025-12-30T12:00:00Z', 'active', ['info inactivity']],
    ['2025-12-30T12:00:01Z', 'active', []],
    ['2025-12-30T12:00:00Z', 'paused', []],
  ])('pushed on %s, project %s', (date, state, expected) => {
    expect(actionsOf(projectWith({ pushedAt: new Date(date) }, state))).toEqual(expected)
  })

  it('counts from the last push of all the repositories', () => {
    const old = { ...createRepository(), pushedAt: new Date('2025-01-01T00:00:00Z') }
    const recent = { ...createRepository(), pushedAt: NOW }

    expect(actionsOf(createProject({ name: 'app', repositories: [old, recent] }))).toEqual([])
  })
})

describe('repositories', () => {
  it('keeps a committed .env critical in a paused project', () => {
    const flaggedFiles = [{ kind: 'committedEnv', path: '.env', url: '', detectedAt: NOW }] as const

    expect(actionsOf(projectWith({ flaggedFiles }, 'paused'))).toEqual(['critical committedEnv'])
  })

  it('groups competing lockfiles by folder', () => {
    const paths = ['package-lock.json', 'pnpm-lock.yaml', 'web/bun.lock', 'web/yarn.lock']
    const flaggedFiles = paths.map(
      (path) => ({ kind: 'competingLockfile', path, url: '', detectedAt: NOW }) as const,
    )

    expect(actionsOf(projectWith({ flaggedFiles }))).toEqual([
      'low competingLockfiles',
      'low competingLockfiles',
    ])
  })
})

describe('flaws', () => {
  it('makes one action of a dependency and its packages, with the commands that fix them', () => {
    const packages = ['ws', 'qs'].map((name) =>
      createVulnerablePackage({ name, dependencyPath: ['express', name] }),
    )
    const project = createProject({
      name: 'app',
      repositories: [createRepository({ vulnerablePackages: packages })],
    })

    expect(listProjectActions(project, NOW)).toMatchObject([
      {
        kind: 'vulnerableDependency',
        level: 'critical',
        dependency: { name: 'express' },
        commands: [{ text: 'npm update qs ws' }],
      },
    ])
  })

  it('gathers the same update of several projects at its worst level', () => {
    const projects = (['low', 'critical'] as const).map((severity) => ({
      ...createProject({
        name: severity,
        repositories: [
          createRepository({
            vulnerablePackages: [
              createVulnerablePackage({
                name: '@scope/ws',
                dependencyPath: ['@scope/ws'],
                advisories: [createKnownAdvisory({ severity })],
              }),
            ],
          }),
        ],
      }),
      id: severity,
    }))
    const actions = listActions(projects, [], NOW)

    expect(actions).toMatchObject([{ kind: 'dependencyUpdate', level: 'critical' }])
    expect(actions.flatMap(projectsOf).map(({ name }) => name)).toEqual(['critical', 'low'])
    expect(actions[0]?.id).toMatch(/^[\w.~-]+$/)
  })

  it('gathers the same end of support of several projects', () => {
    const supportEnds = [
      { product: 'nodejs', version: '20', url: '', endsAt: NOW, advisedVersion: '24' } as const,
    ]
    const projects = ['a', 'b'].map((name) => ({
      ...createProject({ name, repositories: [createRepository({ supportEnds })] }),
      id: name,
    }))
    const actions = listActions(projects, [], NOW)

    expect(describeActions(actions)).toEqual(['moderate runtimeUpdate'])
    expect(actions.flatMap(projectsOf).map(({ name }) => name)).toEqual(['a', 'b'])
  })

  it('puts production first at the same level, even in a paused project', () => {
    const vulnerablePackages = [
      createVulnerablePackage({ name: 'a', dependencyPath: ['a'], isProduction: false }),
      createVulnerablePackage({ name: 'b', dependencyPath: ['b'] }),
    ]
    const actions = listActions(
      [projectWith(createRepository({ vulnerablePackages }), 'paused')],
      [],
      NOW,
    )

    expect(actions).toMatchObject([
      { name: 'b', level: 'critical' },
      { name: 'a', level: 'critical' },
    ])
    expect(actions.map(environmentOf)).toEqual(['production', 'development'])
  })

  it('takes the worst severity of the fixes waiting to go online', () => {
    const advisories = [
      createKnownAdvisory({ severity: 'low' }),
      createKnownAdvisory({ severity: 'high' }),
    ]
    const pendingFixes = [createVulnerablePackage({ advisories })]
    const project = createProject({
      name: 'app',
      repositories: [createRepository({ pendingFixes })],
    })

    expect(actionsOf(project)).toEqual(['high pendingFix'])
  })
})

describe('services', () => {
  it('asks about open questions only', () => {
    const question = { kind: 'variable', signal: 'KEY', file: null, line: null, url: '' } as const
    const project = createProject({
      name: 'app',
      links: [
        createLink('neon', null),
        { ...createLink('brevo', 'email'), missingSince: NOW },
        { ...createLink('ovh', null), isRejected: true, missingSince: NOW },
      ],
      questions: [
        { ...question, id: 'open', isDismissed: false },
        { ...question, id: 'dismissed', isDismissed: true },
      ],
    })

    expect(actionsOf(project)).toEqual([
      'info missingLink',
      'info unknownUsage',
      'info unknownVariable',
    ])
  })
})

it('sorts by level, then by project, each action with its own identifier', () => {
  const environments = [createEnvironment('failed'), createEnvironment('failed', false)]
  const projects = ['b', 'a'].map((name) => ({ ...projectWith({ environments }), id: name, name }))
  const actions = listActions(projects, [{ platform: 'github', expiresAt: NOW }], NOW)

  expect(actions.map((action) => `${action.level} ${projectsOf(action)[0]?.name}`)).toEqual([
    'critical a',
    'critical b',
    'high undefined',
    'moderate a',
    'moderate b',
  ])
  expect(new Set(actions.map(({ id }) => id)).size).toBe(5)
})
