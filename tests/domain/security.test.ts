import type { ProjectState } from '@src/domain/projectState'
import { describeSecurity, groupByDependency } from '@src/domain/security'
import type { SupportEnd } from '@src/domain/supportEnd'
import { expect, it } from 'vitest'
import { createAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T00:00:00Z')

it.each<[ProjectState, boolean, string, string | null]>([
  ['active', true, 'critical', null],
  ['active', false, 'high', 'development'],
  ['paused', true, 'high', 'paused'],
  ['paused', false, 'high', 'paused'],
])('%s project, production %s: %s', (state, isProduction, severity, reduction) => {
  const repositories = [
    createRepository({ vulnerablePackages: [createVulnerablePackage({ isProduction })] }),
  ]

  const { production, development } = describeSecurity({ repositories, state }, NOW)

  expect([...production, ...development]).toMatchObject([
    { isProduction, severity, advisedSeverity: 'critical', reduction },
  ])
})

it('keeps a low severity as it is, without a reason', () => {
  const vulnerable = createVulnerablePackage({
    isProduction: false,
    advisories: [createAdvisory({ severity: 'low' })],
  })

  const { development } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages: [vulnerable] })], state: 'active' },
    NOW,
  )

  expect(development).toMatchObject([{ severity: 'low', reduction: null }])
})

it('advises the highest known fix, with the worst advisory first', () => {
  const vulnerable = createVulnerablePackage({
    advisories: [
      createAdvisory({ id: 'low', severity: 'low', fixedVersion: '1.10.0' }),
      createAdvisory({ id: 'unfixed', severity: 'moderate', fixedVersion: null }),
      createAdvisory({ id: 'high', severity: 'high', fixedVersion: '1.9.0' }),
    ],
  })

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages: [vulnerable] })], state: 'active' },
    NOW,
  )

  expect(production).toMatchObject([
    {
      fixedVersion: '1.10.0',
      isPartlyFixed: true,
      severity: 'high',
      advisories: [{ id: 'high' }, { id: 'unfixed' }, { id: 'low' }],
    },
  ])
})

it.each([
  ['2027-06-29', []],
  ['2027-06-28', [{ severity: 'low', isOver: false }]],
  ['2027-02-28', [{ severity: 'moderate', isOver: false }]],
  ['2026-12-30', [{ severity: 'moderate', isOver: true }]],
])('announces a support ending on %s', (date, expected) => {
  const supportEnd: SupportEnd = {
    product: 'nodejs',
    version: '22',
    url: 'https://code.example/.nvmrc',
    endsAt: new Date(date),
    advisedVersion: '26',
  }

  const { supportAlerts } = describeSecurity(
    { repositories: [createRepository({ supportEnds: [supportEnd] })], state: 'active' },
    NOW,
  )

  expect(supportAlerts).toMatchObject(expected)
})

it('is audited only when every repository is', () => {
  const audited = createRepository()
  const unaudited = createRepository({ isAudited: false })

  const isAudited = [[], [audited, unaudited], [audited]].map(
    (repositories) => describeSecurity({ repositories, state: 'active' }, NOW).isAudited,
  )

  expect(isAudited).toEqual([false, false, true])
})

it('shows once what two repositories share, in production first', () => {
  const inProduction = createRepository({ vulnerablePackages: [createVulnerablePackage()] })
  const inDevelopment = createRepository({
    vulnerablePackages: [createVulnerablePackage({ isProduction: false })],
  })

  const { production, development } = describeSecurity(
    { repositories: [inProduction, inDevelopment], state: 'active' },
    NOW,
  )

  expect(production).toHaveLength(1)
  expect(development).toEqual([])
})

it('groups packages by the dependency that installs them, the worst then the largest first', () => {
  const high = [createAdvisory({ severity: 'high' })]
  const vulnerablePackages = [
    createVulnerablePackage({ name: 'qs', path: ['express', 'qs'], advisories: high }),
    createVulnerablePackage({ name: 'send', path: ['express', 'send'], advisories: high }),
    createVulnerablePackage({ name: 'axios', path: ['axios'], advisories: high }),
    createVulnerablePackage({ name: 'tar', path: ['sharp', 'tar'] }),
  ]

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages })], state: 'active' },
    NOW,
  )
  const groups = groupByDependency(production)

  expect(groups.map(({ name, severity, packages }) => [name, severity, packages.length])).toEqual([
    ['sharp', 'critical', 1],
    ['express', 'high', 2],
    ['axios', 'high', 1],
  ])
})

it('counts once an advisory shared by two versions of a package', () => {
  const low = createAdvisory({ id: 'low', severity: 'low' })
  const high = createAdvisory({ id: 'high', severity: 'high' })
  const vulnerablePackages = [
    createVulnerablePackage({ path: ['app', 'ws'], advisories: [low, high] }),
    createVulnerablePackage({ version: '2.0.0', path: ['app', 'ws'], advisories: [high] }),
    createVulnerablePackage({ name: 'tar', path: ['app', 'tar'], advisories: [high] }),
  ]

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages })], state: 'active' },
    NOW,
  )

  expect(groupByDependency(production)).toMatchObject([{ name: 'app', advisoryCount: 3 }])
})

it('puts a lowered package before one that was low from the start', () => {
  const vulnerablePackages = [
    createVulnerablePackage({
      name: 'ajv',
      isProduction: false,
      advisories: [createAdvisory({ severity: 'low' })],
    }),
    createVulnerablePackage({
      name: 'ws',
      isProduction: false,
      advisories: [createAdvisory({ severity: 'moderate' })],
    }),
  ]

  const { development } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages })], state: 'active' },
    NOW,
  )

  expect(development).toMatchObject([
    { name: 'ws', severity: 'low', reduction: 'development' },
    { name: 'ajv', severity: 'low', reduction: null },
  ])
})
