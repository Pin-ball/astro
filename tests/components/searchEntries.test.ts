import type { SearchEntry } from '@src/components/commands/searchEntries'
import { searchEntries } from '@src/components/commands/searchEntries'
import { expect, it } from 'vitest'

function entry(group: SearchEntry['group'], title: string, keywords = ''): SearchEntry {
  return { id: `${group}/${title}`, group, title, keywords, icon: null }
}

const ENTRIES = [
  entry('commands', 'Ajouter un projet'),
  entry('toDo', 'Mettre à jour vite', 'biclou CVE-2026-1'),
  entry('projects', 'mr-patate', 'Vite et React'),
  entry('projects', 'biclou', 'Vélos'),
]

function find(query: string): string[] {
  return searchEntries(ENTRIES, query).flatMap(({ items }) => items.map(({ title }) => title))
}

it.each([
  ['', ENTRIES.map(({ title }) => title)],
  ['biclou', ['biclou', 'Mettre à jour vite']],
  ['cve-2026-1', ['Mettre à jour vite']],
  ['vite', ['Mettre à jour vite', 'mr-patate']],
  ['VELO', ['biclou']],
  ['jour biclou', ['Mettre à jour vite']],
  ['zzz', []],
])('puts the closest titles first for "%s"', (query, expected) => {
  expect(find(query)).toEqual(expected)
})

it('shows only the first entries of a long group', () => {
  const entries = Array.from({ length: 9 }, (_, index) => entry('services', `Service ${index}`))

  expect(searchEntries(entries, 'service')[0]?.items).toHaveLength(6)
})
