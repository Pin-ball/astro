import { SearchField } from '@src/components/ui/SearchField'
import { INITIAL_LIST_SETTINGS } from '@src/components/workspace/listSettings'
import { useListSettings } from '@src/components/workspace/useListSettings'
import { PATHS } from '@src/paths'
import { ArrowDownUp } from 'lucide-react'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useRef } from 'react'
import { FilterChips } from './FilterChips'
import { FilterMenu } from './FilterMenu'
import { ListRow } from './ListRow'
import { RemovableChip } from './RemovableChip'
import { SortMenu } from './SortMenu'
import type { ListFilter, ListSort } from './selectItems'
import {
  countMatches,
  filterItems,
  groupItems,
  keepOfferedValues,
  toggleFilterValue,
} from './selectItems'
import { useListShortcuts } from './useListShortcuts'

export type ListItem = {
  readonly id: string
  readonly name: string
  readonly subtitle: ReactNode
  readonly searchText: string
  readonly tile: ReactNode
  readonly mark?: ReactNode
}

type SecondaryList<Item extends ListItem> = {
  readonly items: readonly Item[]
  readonly render: (visibleItems: readonly Item[], isSearched: boolean) => ReactNode
}

type ItemListProps<Item extends ListItem> = {
  readonly name: 'projects' | 'services' | 'toDo'
  readonly items: readonly Item[]
  readonly filters: readonly ListFilter<Item>[]
  readonly sorts: readonly [ListSort<Item>, ...ListSort<Item>[]]
  readonly badgeOf?: (item: Item, sort: ListSort<Item>) => ReactNode
  readonly action?: ReactNode
  readonly secondary?: SecondaryList<Item>
}

export function ItemList<Item extends ListItem>({
  name,
  items,
  filters,
  sorts,
  badgeOf,
  action,
  secondary,
}: ItemListProps<Item>) {
  const t = useTranslations('List')
  const { settings: savedSettings, change } = useListSettings(name)
  const segment = useSelectedLayoutSegment()
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  useListShortcuts(listRef, searchRef)

  const settings = {
    ...savedSettings,
    filters: keepOfferedValues(filters, savedSettings.filters),
  }
  const [defaultSort] = sorts
  const sort = sorts.find(({ key }) => key === settings.sort) ?? defaultSort
  const visibleItems = filterItems(items, filters, settings)
  const secondaryItems = filterItems(secondary?.items ?? [], filters, settings)
  const isSearched = settings.query.trim() !== ''
  const defaultId = segment === null ? items.toSorted(defaultSort.compare)[0]?.id : undefined
  const isNarrowed =
    settings.query !== '' || Object.values(settings.filters).some((values) => values.length > 0)
  const isSorted = sort.key !== defaultSort.key
  const searchLabel = t(`${name}.search`, { count: items.length })

  return (
    <>
      <div className="mx-3 mb-2.5 flex gap-2">
        <SearchField
          label={searchLabel}
          value={settings.query}
          inputRef={searchRef}
          onChange={(query) => change({ query })}
        >
          <FilterMenu
            filters={filters}
            chosenValues={settings.filters}
            countOf={(filter, value) => countMatches(items, filters, settings, filter, value)}
            onToggle={({ key }, value) =>
              change({ filters: toggleFilterValue(settings.filters, key, value) })
            }
          />
          <SortMenu sorts={sorts} current={sort} onChange={(key) => change({ sort: key })} />
        </SearchField>
        {action}
      </div>
      {(isNarrowed || isSorted) && (
        <FilterChips
          filters={filters}
          chosenValues={settings.filters}
          visibleCount={visibleItems.length}
          totalCount={items.length}
          isCountHidden={!isNarrowed}
          sortChip={
            isSorted && (
              <RemovableChip
                icon={<ArrowDownUp />}
                label={sort.label}
                removeLabel={t('removeSort', { sort: sort.label })}
                onRemove={() => change({ sort: undefined })}
              />
            )
          }
          onRemove={({ key }) => change({ filters: { ...settings.filters, [key]: [] } })}
        />
      )}
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 pb-6">
        {groupItems(visibleItems, sort).map(({ title, items: groupedItems }) => (
          <section key={title ?? ''} aria-label={title}>
            {title && (
              <h2 className="text-muted-foreground after:bg-border flex items-center gap-2 px-3 pt-5 pb-2 text-xs font-medium after:h-px after:flex-1">
                {title}
                <span className="tabular-nums">{groupedItems.length}</span>
              </h2>
            )}
            {groupedItems.map((item) => (
              <ListRow
                key={item.id}
                href={PATHS[name].detail(item.id)}
                tile={item.tile}
                title={item.name}
                subtitle={item.subtitle}
                mark={item.mark}
                badge={badgeOf?.(item, sort)}
                isCurrent={item.id === segment}
                isShownByDefault={item.id === defaultId}
              />
            ))}
          </section>
        ))}
        {visibleItems.length === 0 && !(isNarrowed && secondaryItems.length > 0) && (
          <div className="text-muted-foreground flex flex-col items-start gap-2 px-3 py-4.5 text-[13px]">
            {items.length === 0 ? t(`${name}.empty`) : t('noResult')}
            {isNarrowed && (
              <button
                type="button"
                className="hover:text-foreground underline underline-offset-3"
                onClick={() => change({ ...INITIAL_LIST_SETTINGS, sort: settings.sort })}
              >
                {t('showAll')}
              </button>
            )}
          </div>
        )}
        {secondary?.render(secondaryItems, isSearched)}
      </div>
    </>
  )
}
