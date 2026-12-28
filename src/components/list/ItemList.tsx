import { PATHS } from '@src/paths'
import { Plus, Search } from 'lucide-react'
import Link from 'next/link'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useRef } from 'react'
import { Tag } from '../ui/Tag'
import { TextInput } from '../ui/TextInput'
import { TextTooltip } from '../ui/TextTooltip'
import { INITIAL_LIST_SETTINGS } from '../workspace/listSettings'
import { useListSettings } from '../workspace/useListSettings'
import { FilterChips } from './FilterChips'
import { FilterMenu } from './FilterMenu'
import { ListRow } from './ListRow'
import { SortMenu } from './SortMenu'
import type { ListFilter, ListSort } from './selectItems'
import { countMatches, filterItems, groupItems, keepOfferedValues } from './selectItems'
import { useListShortcuts } from './useListShortcuts'

export type ListItem = {
  readonly id: string
  readonly name: string
  readonly subtitle: string
  readonly searchText: string
  readonly tile: ReactNode
}

type ItemListProps<Item extends ListItem> = {
  readonly name: 'projects' | 'services'
  readonly items: readonly Item[]
  readonly filters: readonly ListFilter<Item>[]
  readonly sorts: readonly [ListSort<Item>, ...ListSort<Item>[]]
  readonly badgeOf?: (item: Item, sort: ListSort<Item>) => string | undefined
}

export function ItemList<Item extends ListItem>({
  name,
  items,
  filters,
  sorts,
  badgeOf,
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
  const defaultId = segment === null ? items.toSorted(defaultSort.compare)[0]?.id : undefined
  const isNarrowed =
    settings.query !== '' || Object.values(settings.filters).some((values) => values.length > 0)
  const searchLabel = t(`${name}.search`, { count: items.length })

  function toggleFilter({ key }: ListFilter<Item>, value: string): void {
    const values = settings.filters[key] ?? []
    const nextValues = values.includes(value)
      ? values.filter((chosenValue) => chosenValue !== value)
      : [...values, value]

    change({ filters: { ...settings.filters, [key]: nextValues } })
  }

  return (
    <>
      <div className="mx-3 mb-2.5 flex gap-2">
        <div className="bg-hover text-muted-foreground has-[input:focus]:ring-ring flex h-9 min-w-0 flex-1 items-center gap-0.5 rounded-[9px] pr-0.75 pl-2.75 has-[input:focus]:ring-1">
          <Search className="mr-2 size-3.75 shrink-0" />
          <TextInput
            ref={searchRef}
            value={settings.query}
            placeholder={searchLabel}
            aria-label={searchLabel}
            onChange={(event) => change({ query: event.target.value })}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return

              change({ query: '' })
              event.currentTarget.blur()
            }}
          />
          <FilterMenu
            filters={filters}
            chosenValues={settings.filters}
            countOf={(filter, value) => countMatches(items, filters, settings, filter, value)}
            onToggle={toggleFilter}
          />
          <SortMenu sorts={sorts} current={sort} onChange={(key) => change({ sort: key })} />
        </div>
        <TextTooltip label={t(`${name}.add`)}>
          <Link
            href={PATHS[name].new}
            aria-label={t(`${name}.add`)}
            className="bg-hover text-muted-foreground hover:bg-accent hover:text-foreground grid size-9 shrink-0 place-items-center rounded-[9px]"
          >
            <Plus className="size-4" />
          </Link>
        </TextTooltip>
      </div>
      {isNarrowed && (
        <FilterChips
          filters={filters}
          chosenValues={settings.filters}
          visibleCount={visibleItems.length}
          totalCount={items.length}
          onRemove={({ key }) => change({ filters: { ...settings.filters, [key]: [] } })}
        />
      )}
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-2 pb-5">
        {groupItems(visibleItems, sort).map(({ title, items: groupedItems }) => (
          <section key={title ?? ''} aria-label={title}>
            {title && (
              <h2 className="flex items-center gap-2 px-3 pt-4 pb-1.5 text-[13px] font-semibold">
                <Tag>{groupedItems.length}</Tag>
                {title}
              </h2>
            )}
            {groupedItems.map((item) => (
              <ListRow
                key={item.id}
                href={PATHS[name].detail(item.id)}
                tile={item.tile}
                title={item.name}
                subtitle={item.subtitle}
                badge={badgeOf?.(item, sort)}
                isCurrent={item.id === segment}
                isShownByDefault={item.id === defaultId}
              />
            ))}
          </section>
        ))}
        {visibleItems.length === 0 && (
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
      </div>
    </>
  )
}
