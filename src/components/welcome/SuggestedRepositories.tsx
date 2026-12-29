import { RepositoryOptions } from '@src/components/repositories/RepositoryOptions'
import { Button } from '@src/components/ui/Button'
import type { RepositoryRow } from '@src/domain/repositoryOffer'
import { useTranslations } from 'next-intl'
import { useId } from 'react'

type SuggestedRepositoriesProps = {
  readonly rows: readonly RepositoryRow[]
  readonly chosenKeys: ReadonlySet<string>
  readonly onToggle: (key: string) => void
  readonly onChooseAll: (isChosen: boolean) => void
}

export function SuggestedRepositories({
  rows,
  chosenKeys,
  onToggle,
  onChooseAll,
}: SuggestedRepositoriesProps) {
  const t = useTranslations('Welcome')
  const titleId = useId()
  const hasChosenRow = rows.some(({ key }) => chosenKeys.has(key))

  return (
    <section
      aria-labelledby={titleId}
      className="border-primary bg-card mt-7 overflow-hidden rounded-xl border"
    >
      <div className="bg-accent flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3.5">
        <div className="min-w-0 flex-[1_1_260px]">
          <h2 id={titleId} className="text-base font-semibold">
            {t('suggested', { count: rows.length })}
          </h2>
          <p className="text-muted-foreground mt-0.5">{t('suggestedHint')}</p>
        </div>
        <Button onClick={() => onChooseAll(!hasChosenRow)}>
          {t(hasChosenRow ? 'uncheckAll' : 'checkAll')}
        </Button>
      </div>
      <ul className="divide-divider divide-y">
        <RepositoryOptions rows={rows} chosenKeys={chosenKeys} onToggle={onToggle} />
      </ul>
    </section>
  )
}
