import type {
  DeployedRepository,
  DeploymentStatus,
  RecordedDeployment,
} from '@src/domain/deployment'
import {
  describeProduction,
  findProduction,
  groupDeployments,
  hasFailedOrPendingDeployment,
  isUpToDate,
} from '@src/domain/deployment'
import { expect, it } from 'vitest'

const FIRST_DAY = new Date('2026-12-01T10:00:00Z')
const NEXT_DAY = new Date('2026-12-02T10:00:00Z')
const LAST_DAY = new Date('2026-12-03T10:00:00Z')

function deploy(values: Partial<RecordedDeployment>): RecordedDeployment {
  return {
    environment: 'Production',
    isProduction: true,
    commit: 'first',
    commitUrl: 'https://code.example/first',
    status: 'succeeded',
    address: null,
    createdAt: FIRST_DAY,
    ...values,
  }
}

function deployRepository(
  deployments: readonly RecordedDeployment[],
  unreleasedCount = 0,
): DeployedRepository {
  return {
    lastCommit: 'first',
    environments: groupDeployments(deployments),
    unreleased: { count: unreleasedCount, comparisonUrl: 'https://code.example', commits: [] },
  }
}

it('keeps the online version behind a newer failure, production first', () => {
  const environments = groupDeployments([
    deploy({ environment: 'Preview', isProduction: false, status: 'failed', createdAt: LAST_DAY }),
    deploy({}),
    deploy({ commit: 'broken', status: 'failed', createdAt: NEXT_DAY }),
  ])

  expect(environments).toMatchObject([
    { name: 'Production', latest: { commit: 'broken' }, online: { commit: 'first' } },
    { name: 'Preview', online: null },
  ])
})

it.each([
  ['an online version', [deploy({})], { kind: 'online', since: FIRST_DAY, unreleasedCount: 2 }],
  [
    'a newer failure',
    [deploy({}), deploy({ status: 'failed', createdAt: NEXT_DAY })],
    { kind: 'failed', since: NEXT_DAY },
  ],
  [
    'a failure in another production',
    [deploy({ createdAt: LAST_DAY }), deploy({ environment: 'API', status: 'failed' })],
    { kind: 'failed', since: FIRST_DAY },
  ],
  [
    'a deployment in progress',
    [deploy({}), deploy({ status: 'pending', createdAt: NEXT_DAY })],
    { kind: 'deploying' },
  ],
  ['a replaced version', [deploy({ status: 'replaced' })], { kind: 'unknown' }],
  ['a preview alone', [deploy({ isProduction: false })], null],
])('describes production from %s', (_, deployments, state) => {
  expect(describeProduction([deployRepository(deployments, 2)])).toEqual(state)
})

it('describes the first repository that has a production', () => {
  const state = describeProduction([deployRepository([]), deployRepository([deploy({})], 1)])

  expect(state).toMatchObject({ kind: 'online', unreleasedCount: 1 })
})

it('is up to date only where the last commit is in production', () => {
  const repository = deployRepository([
    deploy({}),
    deploy({ environment: 'API', commit: 'older' }),
    deploy({ environment: 'Preview', isProduction: false }),
  ])
  const names = repository.environments
    .filter((environment) => isUpToDate(environment, repository))
    .map(({ name }) => name)

  expect(names).toEqual(['Production'])
})

it('prefers the production that has an online version', () => {
  const replaced = deploy({ status: 'replaced', createdAt: LAST_DAY })
  const preview = deploy({ environment: 'Preview', isProduction: false })
  const api = deploy({ environment: 'API' })

  expect(findProduction(groupDeployments([replaced, preview, api]))?.name).toBe('API')
  expect(findProduction(groupDeployments([replaced, preview]))?.name).toBe('Production')
  expect(findProduction(groupDeployments([preview]))).toBeNull()
})

it.each<[DeploymentStatus, boolean]>([
  ['failed', true],
  ['pending', true],
  ['succeeded', false],
  ['replaced', false],
])('tells whether a %s deployment needs its own line', (status, isShown) => {
  expect(groupDeployments([deploy({ status })]).map(hasFailedOrPendingDeployment)).toEqual([
    isShown,
  ])
})
