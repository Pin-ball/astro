import type { ListSettings } from '@src/components/workspace/listSettings'
import { normalizeText } from '@src/lib/normalizeText'

export type ListFilter<Item> = {
  readonly key: string
  readonly label: string
  readonly options: readonly { readonly value: string; readonly label: string }[]
  readonly matches: (item: Item, value: string) => boolean
}

export type ListSort<Item> = {
  readonly key: string
  readonly label: string
  readonly compare: (first: Item, second: Item) => number
  readonly groupOf?: (item: Item) => string
}

type ItemGroup<Item> = {
  readonly title: string | undefined
  readonly items: readonly Item[]
}

type FilterSettings = Pick<ListSettings, 'query' | 'filters'>

export function chosenOptions<Item>(
  { key, options }: ListFilter<Item>,
  chosenValues: ListSettings['filters'],
): ListFilter<Item>['options'] {
  return options.filter(({ value }) => chosenValues[key]?.includes(value))
}

export function keepOfferedValues<Item>(
  filters: readonly ListFilter<Item>[],
  chosenValues: ListSettings['filters'],
): ListSettings['filters'] {
  return Object.fromEntries(
    filters.map((filter) => [
      filter.key,
      chosenOptions(filter, chosenValues).map(({ value }) => value),
    ]),
  )
}

export function toggleFilterValue(
  chosenValues: ListSettings['filters'],
  key: string,
  value: string,
): ListSettings['filters'] {
  const values = chosenValues[key] ?? []
  const nextValues = values.includes(value)
    ? values.filter((chosenValue) => chosenValue !== value)
    : [...values, value]

  return { ...chosenValues, [key]: nextValues }
}

export function filterItems<Item extends { readonly searchText: string }>(
  items: readonly Item[],
  filters: readonly ListFilter<Item>[],
  settings: FilterSettings,
): Item[] {
  const query = normalizeText(settings.query)

  return items.filter(
    (item) =>
      normalizeText(item.searchText).includes(query) &&
      filters.every(({ key, matches }) => {
        const values = settings.filters[key] ?? []
        return values.length === 0 || values.some((value) => matches(item, value))
      }),
  )
}

export function countMatches<Item extends { readonly searchText: string }>(
  items: readonly Item[],
  filters: readonly ListFilter<Item>[],
  settings: FilterSettings,
  { key, matches }: ListFilter<Item>,
  value: string,
): number {
  const otherFilters = filters.filter((filter) => filter.key !== key)

  return filterItems(items, otherFilters, settings).filter((item) => matches(item, value)).length
}

export function groupItems<Item>(
  items: readonly Item[],
  { compare, groupOf }: ListSort<Item>,
): ItemGroup<Item>[] {
  const groups = new Map<string | undefined, Item[]>()
  for (const item of items.toSorted(compare)) {
    const title = groupOf?.(item)
    groups.set(title, [...(groups.get(title) ?? []), item])
  }

  return [...groups].map(([title, groupedItems]) => ({ title, items: groupedItems }))
}
