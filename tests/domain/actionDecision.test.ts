import type { ActionDecision } from '@src/domain/actionDecision'
import { sortOutActions } from '@src/domain/actionDecision'
import type { Level } from '@src/domain/attention'
import { listActions } from '@src/domain/attention'
import { expect, it } from 'vitest'
import { createProject } from './graph/graphFixtures'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T12:00:00Z')
const HIGH_ACTIONS = listActions(
  [],
  [{ platform: 'github', expiresAt: new Date('2027-01-10T00:00:00Z') }],
  NOW,
)
const POSTPONED = { until: new Date('2026-12-31T00:00:00Z'), reason: null, handledAt: null }
const OVERDUE = { until: NOW, reason: null, handledAt: null }
const IGNORED = { until: null, reason: 'acceptedRisk', handledAt: null } as const
const HANDLED = { until: null, reason: null, handledAt: NOW }

it.each<[string, Pick<ActionDecision, 'until' | 'reason' | 'handledAt'>, Level, boolean]>([
  ['postponed', POSTPONED, 'high', true],
  ['postponed until now', OVERDUE, 'high', false],
  ['postponed, now worse', POSTPONED, 'moderate', false],
  ['ignored', IGNORED, 'high', true],
  ['ignored, now milder', IGNORED, 'critical', true],
  ['ignored, now worse', IGNORED, 'moderate', false],
  ['handled', HANDLED, 'high', true],
])('%s', (_case, outcome, level, isDecided) => {
  const decisions = [
    { actionId: 'tokenExpiry~github', level, knownAdvisories: [], isFoundAgain: false, ...outcome },
  ]
  const { pending, decided } = sortOutActions(HIGH_ACTIONS, decisions, NOW)

  expect([pending.length, decided.length]).toEqual(isDecided ? [0, 1] : [1, 0])
})

it.each([
  ['ignored, same flaws', ['GHSA-a', 'GHSA-b'], IGNORED, true],
  ['ignored, one flaw fixed since', ['GHSA-a', 'GHSA-b', 'GHSA-c'], IGNORED, true],
  ['ignored, a new flaw at the same level', ['GHSA-a'], IGNORED, false],
  ['postponed, a new flaw at the same level', ['GHSA-a'], POSTPONED, true],
])('%s', (_case, knownAdvisories, outcome, isDecided) => {
  const advisories = ['GHSA-a', 'GHSA-b'].map((id) => createKnownAdvisory({ id }))
  const vulnerablePackages = [createVulnerablePackage({ dependencyPath: ['ws'], advisories })]
  const project = createProject({
    name: 'app',
    repositories: [createRepository({ vulnerablePackages })],
  })
  const actions = listActions([project], [], NOW)
  const decisions = [
    {
      actionId: 'dependencyUpdate~ws',
      level: 'critical',
      knownAdvisories,
      isFoundAgain: false,
      ...outcome,
    } as const,
  ]

  expect(sortOutActions(actions, decisions, NOW).decided).toHaveLength(isDecided ? 1 : 0)
})

it('brings back a handled action that a scan found again, and says so', () => {
  const decision = {
    actionId: 'tokenExpiry~github',
    level: 'high',
    knownAdvisories: [],
    isFoundAgain: true,
    ...HANDLED,
  } as const

  expect(sortOutActions(HIGH_ACTIONS, [decision], NOW)).toMatchObject({
    pending: [{ id: 'tokenExpiry~github' }],
    decided: [],
    foundAgainIds: ['tokenExpiry~github'],
  })
})
