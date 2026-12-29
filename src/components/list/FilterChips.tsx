import type { ListSettings } from '@src/components/workspace/listSettings'
import { X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ListFilter } from './selectItems'
import { chosenOptions } from './selectItems'

type FilterChipsProps<Item> = {
  readonly filters: readonly ListFilter<Item>[]
  readonly chosenValues: ListSettings['filters']
  readonly visibleCount: number
  readonly totalCount: number
  readonly onRemove: (filter: ListFilter<Item>) => void
}

const MAX_NAMED_VALUES = 2

export function FilterChips<Item>({
  filters,
  chosenValues,
  visibleCount,
  totalCount,
  onRemove,
}: FilterChipsProps<Item>) {
  const t = useTranslations('List')

  function summarize(filter: ListFilter<Item>): string {
    const chosenLabels = chosenOptions(filter, chosenValues).map(({ label }) => label)

    return chosenLabels.length > MAX_NAMED_VALUES
      ? t('choices', { filter: filter.label, count: chosenLabels.length })
      : chosenLabels.join(t('or'))
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-5 pb-2 text-[12.5px]">
      {filters
        .filter((filter) => chosenOptions(filter, chosenValues).length > 0)
        .map((filter) => (
          <button
            key={filter.key}
            type="button"
            aria-label={t('removeFilter', { filter: summarize(filter) })}
            className="bg-accent hover:bg-border flex h-6.5 max-w-full items-center gap-1.5 rounded-[7px] px-2.5"
            onClick={() => onRemove(filter)}
          >
            <span className="truncate">{summarize(filter)}</span>
            <X className="text-muted-foreground size-3.25 shrink-0" />
          </button>
        ))}
      <span role="status" className="text-muted-foreground ml-auto">
        {t('visible', { visible: visibleCount, total: totalCount })}
      </span>
    </div>
  )
}
