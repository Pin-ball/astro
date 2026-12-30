import type { OfferedRepository } from '@src/domain/repositoryOffer'
import {
  listChosenKeys,
  listPlatformFailures,
  listRepositoryRows,
} from '@src/domain/repositoryOffer'
import { describe, expect, it } from 'vitest'

const NOW = new Date('2026-12-28T10:00:00Z')

function offered(externalId: string, values: Partial<OfferedRepository> = {}): OfferedRepository {
  return {
    externalId,
    fullName: `owner/${externalId}`,
    isArchived: false,
    isFork: false,
    pushedAt: new Date('2026-12-01T10:00:00Z'),
    ...values,
  }
}

function tracked(externalId: string, platform = 'github') {
  return {
    id: `id-${externalId}`,
    platform,
    externalId,
    fullName: `owner/${externalId}`,
    isCiUnread: false,
  }
}

describe('the chosen repositories', () => {
  it('start with recent repositories, without archives or forks', () => {
    const repositories = [
      offered('recent'),
      offered('old', { pushedAt: new Date('2024-12-01T10:00:00Z') }),
      offered('empty', { pushedAt: null }),
      offered('archived', { isArchived: true }),
      offered('fork', { isFork: true }),
    ]
    const rows = listRepositoryRows(
      [{ platform: 'github', failure: null, canReadCi: true, repositories }],
      [],
      NOW,
    )

    expect([...listChosenKeys(rows)]).toEqual(['github/recent'])
  })

  it('keep the tracked repositories, except those no longer offered', () => {
    const rows = listRepositoryRows(
      [
        {
          platform: 'github',
          failure: null,
          canReadCi: true,
          repositories: [
            offered('one', { pushedAt: new Date('2026-11-01T10:00:00Z') }),
            offered('two'),
          ],
        },
        { platform: 'gitlab', failure: 'unavailable', canReadCi: false, repositories: [] },
      ],
      [tracked('one'), tracked('deleted'), tracked('unread', 'gitlab')],
      NOW,
    )

    expect([...listChosenKeys(rows)].toSorted()).toEqual(['github/one', 'gitlab/unread'])
    expect(rows.map(({ key, availability }) => [key, availability])).toEqual([
      ['github/two', 'offered'],
      ['github/one', 'offered'],
      ['github/deleted', 'gone'],
      ['gitlab/unread', 'unread'],
    ])
  })

  it('follow the platform after a refresh, and keep what was decided by hand', () => {
    const decisions = new Map([
      ['github/new', true],
      ['github/deleted', true],
      ['github/dropped', false],
    ])
    const offers = ['new', 'back', 'dropped'].map((id) => offered(id))
    const rows = listRepositoryRows(
      [{ platform: 'github', failure: null, canReadCi: true, repositories: offers }],
      [tracked('back'), tracked('dropped'), tracked('deleted')],
      NOW,
    )

    expect([...listChosenKeys(rows, decisions)].toSorted()).toEqual(['github/back', 'github/new'])
  })
})

it('explains why the repositories of a disconnected platform cannot be read', () => {
  const failures = listPlatformFailures(
    [{ platform: 'github', failure: null, canReadCi: true, repositories: [] }],
    [tracked('one'), tracked('two', 'gitlab'), tracked('three', 'gitlab')],
  )

  expect(failures).toEqual([{ platform: 'gitlab', failure: 'unauthorized' }])
})

it.each([
  ['the platform refuses it', true, true, true],
  ['the platform has no CI reading', false, true, false],
  ['it was read', true, false, false],
])('tells whether the CI is unread when %s', (_case, canReadCi, isCiUnread, expected) => {
  const offer = { platform: 'github', failure: null, canReadCi, repositories: [offered('app')] }
  const rows = listRepositoryRows([offer], [{ ...tracked('app'), isCiUnread }], NOW)

  expect(rows.map((row) => row.isCiUnread)).toEqual([expected])
})
