import type { ListSettings } from '@src/components/workspace/listSettings'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { RemovableChip } from './RemovableChip'
import type { ListFilter } from './selectItems'
import { chosenOptions } from './selectItems'

type FilterChipsProps<Item> = {
  readonly filters: readonly ListFilter<Item>[]
  readonly chosenValues: ListSettings['filters']
  readonly visibleCount: number
  readonly totalCount: number
  readonly isCountHidden?: boolean
  readonly sortChip?: ReactNode
  readonly onRemove: (filter: ListFilter<Item>) => void
}

const MAX_NAMED_VALUES = 2

export function FilterChips<Item>({
  filters,
  chosenValues,
  visibleCount,
  totalCount,
  isCountHidden = false,
  sortChip,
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
          <RemovableChip
            key={filter.key}
            label={summarize(filter)}
            removeLabel={t('removeFilter', { filter: summarize(filter) })}
            onRemove={() => onRemove(filter)}
          />
        ))}
      {sortChip}
      <span role="status" className="text-muted-foreground ml-auto">
        {!isCountHidden && t('visible', { visible: visibleCount, total: totalCount })}
      </span>
    </div>
  )
}
