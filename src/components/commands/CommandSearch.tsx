import { Autocomplete } from '@base-ui/react/autocomplete'
import { OptionHint } from '@src/components/ui/OptionHint'
import { OptionRow } from '@src/components/ui/OptionRow'
import { TextInput } from '@src/components/ui/TextInput'
import { Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { Place } from './searchEntries'
import { searchEntries } from './searchEntries'
import type { Command } from './useCommands'
import { useCommands } from './useCommands'

export type CommandSearchProps = {
  readonly places: readonly Place[]
  readonly hasRepositories: boolean
  readonly onClose: () => void
}

export function CommandSearch({ places, hasRepositories, onClose }: CommandSearchProps) {
  const t = useTranslations('Search')
  const router = useRouter()
  const commands = useCommands(hasRepositories)
  const [query, setQuery] = useState('')

  const entries = [
    ...commands,
    ...places.map(({ href, ...place }): Command => ({ ...place, run: () => router.push(href) })),
  ]
  const groups = searchEntries(entries, query)

  function choose({ run }: Command): void {
    onClose()
    run()
  }

  return (
    <Autocomplete.Root
      open
      inline
      mode="none"
      autoHighlight="always"
      keepHighlight
      items={groups}
      itemToStringValue={({ title }: Command) => title}
      value={query}
      onValueChange={(value, { reason }) => {
        if (reason === 'input-change') setQuery(value)
      }}
    >
      <div className="text-muted-foreground flex h-12.5 items-center gap-2.5 border-b px-4.5">
        <Search className="size-4 shrink-0" />
        <Autocomplete.Input
          placeholder={t('placeholder')}
          aria-label={t('placeholder')}
          render={<TextInput />}
        />
      </div>
      <Autocomplete.List className="max-h-[min(26rem,60dvh)] scroll-py-2 overflow-y-auto p-2">
        {groups.map(({ group, items }) => (
          <Autocomplete.Group key={group} items={items} className="pb-1.5 last:pb-0">
            <Autocomplete.GroupLabel className="text-muted-foreground px-2.5 pt-2 pb-1.5 text-xs font-medium">
              {t(`groups.${group}`)}
            </Autocomplete.GroupLabel>
            {items.map((entry) => (
              <Autocomplete.Item
                key={entry.id}
                value={entry}
                onClick={() => choose(entry)}
                render={<OptionRow />}
              >
                {entry.icon}
                <span className="max-w-3/4 shrink-0 truncate font-medium">{entry.title}</span>
                {entry.hint && <OptionHint>{entry.hint}</OptionHint>}
              </Autocomplete.Item>
            ))}
          </Autocomplete.Group>
        ))}
      </Autocomplete.List>
      <Autocomplete.Empty>
        {groups.length === 0 && <p className="text-muted-foreground px-4.5 pb-4">{t('empty')}</p>}
      </Autocomplete.Empty>
    </Autocomplete.Root>
  )
}
