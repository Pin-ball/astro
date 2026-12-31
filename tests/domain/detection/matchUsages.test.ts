import type { LinkUsage } from '@src/domain/detection/matchUsages'
import { matchUsages } from '@src/domain/detection/matchUsages'
import type { Usage } from '@src/domain/usage'
import { describe, expect, it } from 'vitest'

const LINK: LinkUsage = { id: 'link', isManual: false, detectedUsage: null, manualUsage: null }

describe('matchUsages', () => {
  it.each<[string, LinkUsage[], (Usage | null)[], string[][]]>([
    ['a new usage', [], ['email'], [[]]],
    [
      'the detected usage, even corrected',
      [{ ...LINK, detectedUsage: 'database', manualUsage: 'auth' }],
      ['database'],
      [['link']],
    ],
    [
      'a manual link of the same usage',
      [{ ...LINK, isManual: true, manualUsage: 'auth' }],
      ['auth'],
      [['link']],
    ],
    [
      'a manual link of another usage',
      [{ ...LINK, isManual: true, manualUsage: 'auth' }],
      ['database'],
      [[]],
    ],
    ['the open link, for one usage only', [LINK], ['database', 'auth'], [['link'], []]],
    [
      'the open link corrected to that usage first',
      [{ ...LINK, manualUsage: 'auth' }],
      ['database', 'auth'],
      [[], ['link']],
    ],
    [
      'every link when the usage is open',
      [
        { ...LINK, detectedUsage: 'auth' },
        { ...LINK, id: 'other', detectedUsage: 'database' },
      ],
      [null],
      [['link', 'other']],
    ],
  ])('finds %s', (_, links, usages, expected) => {
    const matches = matchUsages(
      links,
      usages.map((usage) => ({ usage })),
    )

    expect(matches.map(({ projectServiceIds }) => projectServiceIds)).toEqual(expected)
  })
})
