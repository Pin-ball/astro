import { normalizeText } from '@src/lib/normalizeText'
import type { ReactNode } from 'react'

const ENTRY_GROUPS = ['commands', 'toDo', 'projects', 'services', 'pages'] as const

type EntryGroup = (typeof ENTRY_GROUPS)[number]

export type SearchEntry = {
  readonly id: string
  readonly group: EntryGroup
  readonly title: string
  readonly keywords?: string
  readonly hint?: string
  readonly icon: ReactNode
}

export type Place = SearchEntry & { readonly href: string }

type FoundGroup<Entry> = {
  readonly group: EntryGroup
  readonly items: readonly Entry[]
}

const MAX_ENTRIES_PER_GROUP = 6

function rankOf({ title, keywords = '' }: SearchEntry, query: string): number | null {
  const normalizedTitle = normalizeText(title)
  const words = query.split(' ')
  const text = `${normalizedTitle} ${normalizeText(keywords)}`

  if (!words.every((word) => text.includes(word))) return null
  if (normalizedTitle.startsWith(query)) return 0

  return words.every((word) => normalizedTitle.includes(word)) ? 1 : 2
}

export function searchEntries<Entry extends SearchEntry>(
  entries: readonly Entry[],
  text: string,
): FoundGroup<Entry>[] {
  const query = normalizeText(text)
  const matches = entries
    .flatMap((entry) => {
      const rank = rankOf(entry, query)
      return rank === null ? [] : [{ entry, rank }]
    })
    .toSorted((first, second) => first.rank - second.rank)

  return ENTRY_GROUPS.map((group) => ({
    group,
    matches: matches.filter(({ entry }) => entry.group === group),
  }))
    .filter((found) => found.matches.length > 0)
    .toSorted((first, second) => (first.matches[0]?.rank ?? 0) - (second.matches[0]?.rank ?? 0))
    .map((found) => ({
      group: found.group,
      items: found.matches.slice(0, MAX_ENTRIES_PER_GROUP).map(({ entry }) => entry),
    }))
}
