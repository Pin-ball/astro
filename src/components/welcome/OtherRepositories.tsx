import { Collapsible } from '@base-ui/react/collapsible'
import { Card } from '@src/components/detail/Card'
import { filterRepositories } from '@src/components/repositories/filterRepositories'
import { RepositoryOptions } from '@src/components/repositories/RepositoryOptions'
import { SearchField } from '@src/components/ui/SearchField'
import type { RepositoryRow } from '@src/domain/repositoryOffer'
import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

type OtherRepositoriesProps = {
  readonly rows: readonly RepositoryRow[]
  readonly chosenKeys: ReadonlySet<string>
  readonly isOpenByDefault: boolean
  readonly onToggle: (key: string) => void
}

export function OtherRepositories({
  rows,
  chosenKeys,
  isOpenByDefault,
  onToggle,
}: OtherRepositoriesProps) {
  const t = useTranslations()
  const [query, setQuery] = useState('')
  const visibleRows = filterRepositories(rows, query)

  return (
    <Collapsible.Root defaultOpen={isOpenByDefault} className="mt-6">
      <Collapsible.Trigger className="group text-muted-foreground hover:text-foreground flex min-h-8 items-center gap-2 font-medium">
        <ChevronDown className="size-4 -rotate-90 transition-transform group-data-panel-open:rotate-0" />
        {t('Welcome.others', { count: rows.length })}
      </Collapsible.Trigger>
      <Collapsible.Panel>
        <div className="my-3 flex">
          <SearchField label={t('Repositories.search')} value={query} onChange={setQuery} />
        </div>
        {visibleRows.length > 0 ? (
          <Card>
            <RepositoryOptions rows={visibleRows} chosenKeys={chosenKeys} onToggle={onToggle} />
          </Card>
        ) : (
          <p className="text-muted-foreground">{t('List.noResult')}</p>
        )}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
