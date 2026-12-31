import { compareRows } from '@src/db/compareRows'
import { expect, it } from 'vitest'

const BEFORE = new Date('2026-12-01T00:00:00Z')
const NOW = new Date('2026-12-30T00:00:00Z')

const PREVIOUS_ROWS = ['same', 'changed', 'gone'].map((name) => ({
  id: `id-${name}`,
  detectedAt: BEFORE,
  name,
  path: ['app', name],
  title: 'old',
}))

function compare(nextRows: readonly { name: string; path: string[]; title: string }[]) {
  return compareRows({
    previousRows: PREVIOUS_ROWS,
    nextRows,
    keyOf: ({ name }) => name,
    findOrigin: ({ name }) => (name === 'moved' ? BEFORE : undefined),
    now: NOW,
  })
}

it('writes only what differs, and dates only what is new', () => {
  const same = { name: 'same', path: ['app', 'same'], title: 'old' }
  const changed = { name: 'changed', path: ['app', 'changed'], title: 'new' }
  const added = { name: 'new', path: ['new'], title: 'new' }
  const moved = { name: 'moved', path: ['moved'], title: 'new' }

  expect(compare([same, changed, added, added, moved])).toEqual({
    created: [
      { ...added, detectedAt: NOW },
      { ...moved, detectedAt: BEFORE },
    ],
    updated: [{ id: 'id-changed', values: changed }],
    removedIds: ['id-gone'],
  })
})
