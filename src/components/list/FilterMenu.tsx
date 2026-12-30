import { Popover } from '@base-ui/react/popover'
import { IconButton } from '@src/components/ui/IconButton'
import { TextInput } from '@src/components/ui/TextInput'
import type { ListSettings } from '@src/components/workspace/listSettings'
import { normalizeText } from '@src/lib/normalizeText'
import { ArrowLeft, ChevronRight, ListFilterIcon, Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { KeyboardEvent } from 'react'
import { useRef, useState } from 'react'
import { FilterOption } from './FilterOption'
import { OptionButton } from './OptionButton'
import type { ListFilter } from './selectItems'
import { chosenOptions } from './selectItems'

type FilterMenuProps<Item> = {
  readonly filters: readonly ListFilter<Item>[]
  readonly chosenValues: ListSettings['filters']
  readonly countOf: (filter: ListFilter<Item>, value: string) => number
  readonly onToggle: (filter: ListFilter<Item>, value: string) => void
}

const SEARCHABLE_OPTION_COUNT = 8

function focusNeighbor(popup: HTMLElement, step: 1 | -1): void {
  const targets = [...popup.querySelectorAll<HTMLElement>('input, button:enabled')]
  const index = targets.findIndex((target) => target.matches(':focus'))

  targets[index + step]?.focus()
}

export function FilterMenu<Item>({
  filters,
  chosenValues,
  countOf,
  onToggle,
}: FilterMenuProps<Item>) {
  const t = useTranslations('List')
  const popup = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [openKey, setOpenKey] = useState<string>()
  const [query, setQuery] = useState('')

  const activeCount = filters.flatMap((filter) => chosenOptions(filter, chosenValues)).length
  const openFilter = filters.find((filter) => filter.key === openKey)
  const searchedFilters = openFilter ? [openFilter] : filters
  const hasSearch = !openFilter || openFilter.options.length >= SEARCHABLE_OPTION_COUNT
  const showsOptions = openFilter !== undefined || query !== ''
  const matches = searchedFilters
    .map((filter) => ({
      filter,
      options: filter.options.filter(({ label }) =>
        normalizeText(label).includes(normalizeText(query)),
      ),
    }))
    .filter(({ options }) => options.length > 0)

  function browse(key: string | undefined): void {
    setOpenKey(key)
    setQuery('')
    popup.current?.focus()
  }

  function navigate(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && popup.current) focusNeighbor(popup.current, 1)
    else if (event.key === 'ArrowUp' && popup.current) focusNeighbor(popup.current, -1)
    else return

    event.preventDefault()
  }

  return (
    <Popover.Root
      open={isOpen}
      onOpenChange={(nextIsOpen, details) => {
        if (details.reason === 'escape-key' && openKey !== undefined) {
          details.cancel()
          browse(undefined)
          return
        }

        setIsOpen(nextIsOpen)
        setOpenKey(undefined)
        setQuery('')
      }}
    >
      <Popover.Trigger
        render={
          <IconButton
            label={t('filter')}
            detail={activeCount > 0 ? t('activeFilters', { count: activeCount }) : undefined}
            isActive={activeCount > 0}
          >
            <ListFilterIcon />
          </IconButton>
        }
      />
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={6} className="z-40">
          <Popover.Popup
            ref={popup}
            aria-label={openFilter?.label ?? t('filter')}
            className="bg-popover shadow-popup flex max-h-[min(25rem,var(--available-height))] w-75 max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-xl border outline-none"
            onKeyDown={navigate}
          >
            {openFilter && (
              <button
                type="button"
                className="hover:bg-hover flex h-10 shrink-0 items-center gap-2.25 border-b px-3.5 text-[13px] font-semibold -outline-offset-2"
                onClick={() => browse(undefined)}
              >
                <ArrowLeft className="text-muted-foreground size-3.75" />
                {openFilter.label}
              </button>
            )}
            {hasSearch && (
              <div className="text-muted-foreground flex h-10.5 shrink-0 items-center gap-2.25 border-b px-3.5">
                <Search className="size-3.75" />
                <TextInput
                  value={query}
                  placeholder={t('searchFilter')}
                  aria-label={t('searchFilter')}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {!showsOptions &&
                filters.map((filter) => (
                  <OptionButton key={filter.key} onClick={() => browse(filter.key)}>
                    <span className="flex-1">{filter.label}</span>
                    <span className="max-w-3/5 truncate text-[12.5px]">
                      {chosenOptions(filter, chosenValues)
                        .map(({ label }) => label)
                        .join(', ')}
                    </span>
                    <ChevronRight className="text-muted-foreground" />
                  </OptionButton>
                ))}
              {showsOptions &&
                matches.map(({ filter, options }) => (
                  <div key={filter.key}>
                    {!openFilter && (
                      <h3 className="text-muted-foreground px-2.25 pt-2.25 pb-1 text-xs font-medium">
                        {filter.label}
                      </h3>
                    )}
                    {options.map(({ value, label }) => (
                      <FilterOption
                        key={value}
                        label={label}
                        count={countOf(filter, value)}
                        isChosen={chosenValues[filter.key]?.includes(value) ?? false}
                        onToggle={() => onToggle(filter, value)}
                      />
                    ))}
                  </div>
                ))}
              {showsOptions && matches.length === 0 && (
                <p className="text-muted-foreground px-2.25 py-2 text-[12.5px]">{t('noResult')}</p>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
