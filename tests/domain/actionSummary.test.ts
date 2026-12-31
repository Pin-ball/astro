import { compareToDo, summarizeByProject } from '@src/domain/actionSummary'
import { listActions } from '@src/domain/attention'
import type { Severity } from '@src/domain/vulnerability'
import { expect, it } from 'vitest'
import { createProject } from './graph/graphFixtures'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const NOW = new Date('2026-12-30T12:00:00Z')

function vulnerableProject(name: string, severities: Readonly<Record<string, Severity>>) {
  const vulnerablePackages = Object.entries(severities).map(([packageName, severity]) =>
    createVulnerablePackage({
      name: packageName,
      dependencyPath: [packageName],
      advisories: [createKnownAdvisory({ severity })],
    }),
  )

  return createProject({ name, repositories: [createRepository({ vulnerablePackages })] })
}

it('rates each project by its own flaws, even in a shared update', () => {
  const projects = [
    vulnerableProject('light', { vite: 'low' }),
    vulnerableProject('severe', { vite: 'critical', ws: 'moderate' }),
    createProject({ name: 'fine' }),
  ]
  const summaries = summarizeByProject(listActions(projects, [], NOW))

  expect(Object.fromEntries(summaries)).toEqual({
    light: { level: 'low', count: 1 },
    severe: { level: 'critical', count: 2 },
  })
})

it('sorts the most serious projects first, and those with nothing to do last', () => {
  const projects = [
    { name: 'a', toDo: null },
    { name: 'c', toDo: { level: 'info', count: 4 } },
    { name: 'd', toDo: { level: 'high', count: 1 } },
    { name: 'b', toDo: { level: 'high', count: 1 } },
  ] as const

  expect(projects.toSorted(compareToDo).map(({ name }) => name)).toEqual(['b', 'd', 'c', 'a'])
})
