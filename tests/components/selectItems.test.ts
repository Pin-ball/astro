import type { ListFilter } from '@src/components/list/selectItems'
import {
  countMatches,
  filterItems,
  groupItems,
  keepOfferedValues,
} from '@src/components/list/selectItems'
import { describe, expect, it } from 'vitest'

type Item = {
  readonly searchText: string
  readonly state: string
  readonly services: readonly string[]
}

const ITEMS: readonly Item[] = [
  { searchText: 'biclou Vélos', state: 'active', services: ['Neon', 'Vercel'] },
  { searchText: 'automaton', state: 'paused', services: ['Vercel'] },
  { searchText: 'solstice', state: 'active', services: ['Supabase'] },
]

const STATE: ListFilter<Item> = {
  key: 'state',
  label: 'State',
  options: [],
  matches: (item, value) => item.state === value,
}
const SERVICE: ListFilter<Item> = {
  key: 'service',
  label: 'Service',
  options: [],
  matches: (item, value) => item.services.includes(value),
}
const FILTERS = [STATE, SERVICE]

function namesOf(items: readonly Item[]): string[] {
  return items.map((item) => item.searchText.split(' ')[0] ?? '')
}

describe('filterItems', () => {
  it.each([
    ['', {}, ['biclou', 'automaton', 'solstice']],
    ['VELO', {}, ['biclou']],
    ['', { service: ['Neon', 'Supabase'] }, ['biclou', 'solstice']],
    ['', { service: ['Vercel'], state: ['paused'] }, ['automaton']],
    ['', { service: [] }, ['biclou', 'automaton', 'solstice']],
  ])('keeps the items matching %j and %j', (query, filters, names) => {
    expect(namesOf(filterItems(ITEMS, FILTERS, { query, filters }))).toEqual(names)
  })
})

describe('keepOfferedValues', () => {
  it('forgets the values that are no longer offered', () => {
    const filters = [{ ...SERVICE, options: [{ value: 'Neon', label: 'Neon' }] }]

    expect(keepOfferedValues(filters, { service: ['Neon', 'Brevo'] })).toEqual({
      service: ['Neon'],
    })
  })
})

describe('countMatches', () => {
  it('ignores the other choices of the same filter only', () => {
    const settings = { query: '', filters: { service: ['Neon'], state: ['active'] } }

    expect(countMatches(ITEMS, FILTERS, settings, SERVICE, 'Supabase')).toBe(1)
    expect(countMatches(ITEMS, FILTERS, settings, SERVICE, 'Vercel')).toBe(1)
    expect(countMatches(ITEMS, FILTERS, settings, STATE, 'paused')).toBe(0)
  })
})

describe('groupItems', () => {
  const compare = (first: Item, second: Item) => first.searchText.localeCompare(second.searchText)

  it('keeps the sorted order inside and between groups', () => {
    const groups = groupItems(ITEMS, {
      key: 'name',
      label: 'Name',
      compare,
      groupOf: ({ state }) => state,
    })

    expect(groups.map(({ title, items }) => [title, namesOf(items)])).toEqual([
      ['paused', ['automaton']],
      ['active', ['biclou', 'solstice']],
    ])
  })

  it('returns a single group without a title when the sort has none', () => {
    const groups = groupItems(ITEMS, { key: 'name', label: 'Name', compare })

    expect(groups.map(({ title, items }) => [title, items.length])).toEqual([[undefined, 3]])
  })
})
