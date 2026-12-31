import type { Scan, ScanStep } from '@src/domain/scan'
import { mostAdvancedScan, summarizeScan } from '@src/domain/scan'
import { describe, expect, it } from 'vitest'

function scanWith(states: readonly ScanStep['state'][], values: Partial<Scan> = {}): Scan {
  const steps = states.map((state, index) => ({
    repositoryId: String(index),
    platform: null,
    state,
    failure: null,
    isPartial: false,
    newServices: 0,
    missingServices: 0,
    resolvedActions: 0,
    hasNewCode: false,
    hasNewVersion: false,
  }))

  return {
    id: '1',
    isFirst: false,
    startedAt: '2026-12-28T09:00:00.000Z',
    finishedAt: null,
    steps,
    news: null,
    ...values,
  }
}

describe('mostAdvancedScan', () => {
  const early = scanWith(['done', 'pending'])
  const late = scanWith(['done', 'failed'])
  const finished = scanWith(['done'], { finishedAt: '2026-12-28T10:00:00.000Z' })
  const next = scanWith(['pending'], { id: '2' })

  it.each([
    ['answers received out of order', early, late, late],
    ['a scan finished elsewhere', late, finished, finished],
    ['a new scan', finished, next, next],
    ['no known scan yet', undefined, early, early],
  ])('keeps the right one for %s', (_, first, second, expected) => {
    expect(mostAdvancedScan(first, second)).toBe(expected)
    expect(mostAdvancedScan(second, first)).toBe(expected)
  })
})

it('counts repositories and connectors apart once a scan is over', () => {
  const [repository] = scanWith(['failed']).steps
  if (!repository) throw new Error('Expected a step')
  const connector = { ...repository, repositoryId: null, platform: 'neon' }

  expect(
    summarizeScan({ steps: [repository, connector, { ...connector, state: 'done' }] }),
  ).toMatchObject({ total: 3, finished: 3, read: 0, failed: 1, failedPlatforms: 1 })
})
