import { describeSecurity, groupByDependency } from '@src/domain/security'
import type { SupportEnd } from '@src/domain/supportEnd'
import { expect, it } from 'vitest'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T00:00:00Z')

it.each([true, false])('keeps the severity of the advisory, production %s', (isProduction) => {
  const repositories = [
    createRepository({ vulnerablePackages: [createVulnerablePackage({ isProduction })] }),
  ]

  const { production, development } = describeSecurity({ repositories }, NOW)

  expect([...production, ...development]).toMatchObject([{ isProduction, severity: 'critical' }])
})

it('advises the highest known fix, with the worst advisory first', () => {
  const vulnerable = createVulnerablePackage({
    advisories: [
      createKnownAdvisory({ id: 'low', severity: 'low', fixedVersion: '1.10.0' }),
      createKnownAdvisory({ id: 'unfixed', severity: 'moderate', fixedVersion: null }),
      createKnownAdvisory({ id: 'high', severity: 'high', fixedVersion: '1.9.0' }),
    ],
  })

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages: [vulnerable] })] },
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
    { repositories: [createRepository({ supportEnds: [supportEnd] })] },
    NOW,
  )

  expect(supportAlerts).toMatchObject(expected)
})

it('is audited only when every repository is', () => {
  const audited = createRepository()
  const unaudited = createRepository({ isAudited: false })

  const isAudited = [[], [audited, unaudited], [audited]].map(
    (repositories) => describeSecurity({ repositories }, NOW).isAudited,
  )

  expect(isAudited).toEqual([false, false, true])
})

it('shows once what two repositories share, in production first', () => {
  const inProduction = createRepository({ vulnerablePackages: [createVulnerablePackage()] })
  const inDevelopment = createRepository({
    vulnerablePackages: [createVulnerablePackage({ isProduction: false })],
  })

  const { production, development } = describeSecurity(
    { repositories: [inProduction, inDevelopment] },
    NOW,
  )

  expect(production).toHaveLength(1)
  expect(development).toEqual([])
})

it('groups packages by the dependency that installs them, the worst then the largest first', () => {
  const high = [createKnownAdvisory({ severity: 'high' })]
  const vulnerablePackages = [
    createVulnerablePackage({ name: 'qs', dependencyPath: ['express', 'qs'], advisories: high }),
    createVulnerablePackage({
      name: 'send',
      dependencyPath: ['express', 'send'],
      advisories: high,
    }),
    createVulnerablePackage({ name: 'axios', dependencyPath: ['axios'], advisories: high }),
    createVulnerablePackage({ name: 'tar', dependencyPath: ['sharp', 'tar'] }),
  ]

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages })] },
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
  const low = createKnownAdvisory({ id: 'low', severity: 'low' })
  const high = createKnownAdvisory({ id: 'high', severity: 'high' })
  const vulnerablePackages = [
    createVulnerablePackage({ dependencyPath: ['app', 'ws'], advisories: [low, high] }),
    createVulnerablePackage({
      version: '2.0.0',
      dependencyPath: ['app', 'ws'],
      advisories: [high],
    }),
    createVulnerablePackage({ name: 'tar', dependencyPath: ['app', 'tar'], advisories: [high] }),
  ]

  const { production } = describeSecurity(
    { repositories: [createRepository({ vulnerablePackages })] },
    NOW,
  )

  expect(groupByDependency(production)).toMatchObject([{ name: 'app', advisoryCount: 3 }])
})
