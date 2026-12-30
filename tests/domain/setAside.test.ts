import type { Level } from '@src/domain/attention'
import { listActions } from '@src/domain/attention'
import type { SetAside } from '@src/domain/setAside'
import { sortOutActions } from '@src/domain/setAside'
import { expect, it } from 'vitest'
import { createProject } from './graph/graphFixtures'
import { createAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T12:00:00Z')
const HIGH_ACTIONS = listActions(
  [],
  [{ platform: 'github', expiresAt: new Date('2027-01-10T00:00:00Z') }],
  NOW,
)
const POSTPONED = { until: new Date('2026-12-31T00:00:00Z'), reason: null }
const OVERDUE = { until: NOW, reason: null }
const IGNORED = { until: null, reason: 'acceptedRisk' } as const

it.each<[string, Pick<SetAside, 'until' | 'reason'>, Level, boolean]>([
  ['postponed', POSTPONED, 'high', true],
  ['postponed until now', OVERDUE, 'high', false],
  ['postponed, now worse', POSTPONED, 'moderate', false],
  ['ignored', IGNORED, 'high', true],
  ['ignored, now milder', IGNORED, 'critical', true],
  ['ignored, now worse', IGNORED, 'moderate', false],
])('%s', (_case, outcome, level, isSetAside) => {
  const setAsides = [{ actionId: 'tokenExpiry~github', level, knownAdvisories: [], ...outcome }]
  const { pending, setAside } = sortOutActions(HIGH_ACTIONS, setAsides, NOW)

  expect([pending.length, setAside.length]).toEqual(isSetAside ? [0, 1] : [1, 0])
})

it.each([
  ['ignored, same flaws', ['GHSA-a', 'GHSA-b'], IGNORED, true],
  ['ignored, one flaw fixed since', ['GHSA-a', 'GHSA-b', 'GHSA-c'], IGNORED, true],
  ['ignored, a new flaw at the same level', ['GHSA-a'], IGNORED, false],
  ['postponed, a new flaw at the same level', ['GHSA-a'], POSTPONED, true],
])('%s', (_case, knownAdvisories, outcome, isSetAside) => {
  const advisories = ['GHSA-a', 'GHSA-b'].map((id) => createAdvisory({ id }))
  const vulnerablePackages = [createVulnerablePackage({ path: ['ws'], advisories })]
  const project = createProject({
    name: 'app',
    repositories: [createRepository({ vulnerablePackages })],
  })
  const actions = listActions([project], [], NOW)
  const setAsides = [
    { actionId: 'dependencyUpdate~ws', level: 'critical', knownAdvisories, ...outcome } as const,
  ]

  expect(sortOutActions(actions, setAsides, NOW).setAside).toHaveLength(isSetAside ? 1 : 0)
})
