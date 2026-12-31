import { listActions } from '@src/domain/attention'
import { listNews, summarizeNews } from '@src/domain/news'
import { describe, expect, it } from 'vitest'
import { createProject } from './graph/graphFixtures'
import { createKnownAdvisory, createRepository, createVulnerablePackage } from './securityFixtures'

const LONG_AGO = new Date('2026-12-01T00:00:00Z')
const DURING = new Date('2026-12-30T12:01:00Z')
const AFTER = new Date('2026-12-30T13:00:00Z')

const SCAN = {
  startedAt: new Date('2026-12-30T12:00:00Z'),
  finishedAt: new Date('2026-12-30T12:02:00Z'),
  previousStartedAt: new Date('2026-12-29T12:00:00Z'),
}

function vulnerableProject(id: string, detections: Readonly<Record<string, Date>>) {
  const advisories = Object.entries(detections).map(([advisory, detectedAt]) =>
    createKnownAdvisory({ id: advisory, detectedAt }),
  )
  const vulnerablePackages = [createVulnerablePackage({ dependencyPath: ['ws'], advisories })]

  return {
    ...createProject({ name: id, repositories: [createRepository({ vulnerablePackages })] }),
    id,
  }
}

describe('news of an update', () => {
  it.each([
    ['known flaws', [{ a: LONG_AGO }], []],
    ['only new flaws', [{ a: DURING, b: DURING }], [{ kind: 'newAction' }]],
    ['a new flaw among others', [{ a: LONG_AGO, b: DURING }], [{ kind: 'newFlaws', count: 1 }]],
    ['a flaw known in another project', [{ a: LONG_AGO }, { a: DURING }], []],
    ['a date set outside the scan', [{ a: AFTER }], []],
  ])('%s', (_case, detections, expected) => {
    const projects = detections.map((dates, index) => vulnerableProject(String(index), dates))
    const news = listNews(listActions(projects, [], AFTER), SCAN)

    expect([...news.values()]).toEqual(expected)
  })
})

it('has no news on the first scan', () => {
  const actions = listActions([vulnerableProject('app', { a: DURING })], [], AFTER)

  expect(listNews(actions, undefined).size).toBe(0)
})

it('counts new actions apart from new flaws in known ones', () => {
  const news = new Map([
    ['a', { kind: 'newAction' }],
    ['b', { kind: 'newFlaws', count: 2 }],
    ['c', { kind: 'newFlaws', count: 1 }],
  ] as const)

  expect(summarizeNews(news)).toEqual({ newActions: 1, newFlaws: 3 })
})
