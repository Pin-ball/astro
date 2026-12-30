import { Collapsible } from '@base-ui/react/collapsible'
import type { ListItem } from '@src/components/list/ItemList'
import { ListRow } from '@src/components/list/ListRow'
import { PATHS } from '@src/paths'
import { ChevronDown } from 'lucide-react'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'

type SetAsideListProps = {
  readonly items: readonly ListItem[]
  readonly isSearched: boolean
}

export function SetAsideList({ items, isSearched }: SetAsideListProps) {
  const t = useTranslations('SetAside')
  const segment = useSelectedLayoutSegment()
  if (items.length === 0) return null

  return (
    <Collapsible.Root
      defaultOpen={isSearched || items.some(({ id }) => id === segment)}
      render={<section aria-label={t('title')} />}
    >
      <h2>
        <Collapsible.Trigger className="group text-muted-foreground hover:text-foreground after:bg-border flex w-full items-center gap-2 px-3 pt-5 pb-2 text-xs font-medium after:h-px after:flex-1">
          {t('title')}
          <span className="tabular-nums">{items.length}</span>
          <ChevronDown className="size-3.5 transition-transform group-data-panel-open:rotate-180" />
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Panel>
        {items.map(({ id, name, subtitle, tile, mark }) => (
          <ListRow
            key={id}
            href={PATHS.toDo.detail(id)}
            tile={tile}
            title={name}
            subtitle={subtitle}
            mark={mark}
            isCurrent={id === segment}
            isShownByDefault={false}
          />
        ))}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
