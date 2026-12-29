'use client'

import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { filterRepositories } from '@src/components/repositories/filterRepositories'
import { RepositoryNotices } from '@src/components/repositories/RepositoryNotices'
import { RepositoryOptions } from '@src/components/repositories/RepositoryOptions'
import { useRepositoryChoice } from '@src/components/repositories/useRepositoryChoice'
import { useScanning } from '@src/components/scanning/ScanProvider'
import { useScanSummary } from '@src/components/scanning/useScanSummary'
import { Button } from '@src/components/ui/Button'
import { SearchField } from '@src/components/ui/SearchField'
import { Tile } from '@src/components/ui/Tile'
import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { listChosenKeys } from '@src/domain/repositoryOffer'
import { PATHS } from '@src/paths'
import { GitBranch } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function TrackedRepositories(offer: RepositoryOffer) {
  const t = useTranslations()
  const { rows } = offer
  const { scan } = useScanning()
  const describeScan = useScanSummary()
  const { chosenKeys, chosenRows, isPending, reset, toggle, save } = useRepositoryChoice(rows)
  const [query, setQuery] = useState('')

  const initialKeys = listChosenKeys(rows)
  const isEdited = rows.some(({ key }) => chosenKeys.has(key) !== initialKeys.has(key))
  const addedCount = chosenRows.filter(({ repositoryId }) => repositoryId === null).length
  const removedCount = rows.filter(
    ({ key, repositoryId, availability }) =>
      repositoryId !== null && availability !== 'unread' && !chosenKeys.has(key),
  ).length
  const visibleRows = filterRepositories(rows, query)
  const groups = [
    {
      title: t('Repositories.tracked'),
      rows: visibleRows.filter(({ repositoryId }) => repositoryId !== null),
    },
    {
      title: t('Repositories.untracked'),
      rows: visibleRows.filter(({ repositoryId }) => repositoryId === null),
    },
  ]

  return (
    <Detail
      title={t('Settings.repositories')}
      parent={{ href: PATHS.settings.list, label: t('Settings.title') }}
      footer={
        addedCount + removedCount > 0 && (
          <>
            <Button variant="primary" disabled={isPending || chosenKeys.size === 0} onClick={save}>
              {t(chosenKeys.size === 0 ? 'Repositories.chooseOne' : 'Repositories.save')}
            </Button>
            {isEdited && (
              <Button disabled={isPending} onClick={reset}>
                {t('Actions.cancel')}
              </Button>
            )}
            <span className="text-muted-foreground ml-auto self-center text-[13px]">
              {t('Repositories.changes', { added: addedCount, removed: removedCount })}
            </span>
          </>
        )
      }
    >
      <DetailHeader
        tile={
          <Tile size="large">
            <GitBranch />
          </Tile>
        }
        title={t('Settings.repositories')}
        subtitle={t('Repositories.scope')}
        facts={scan && scan.finishedAt !== null && <span>{describeScan(scan)}</span>}
      />
      <RepositoryNotices {...offer} />
      <div className="mt-7 flex">
        <SearchField label={t('Repositories.search')} value={query} onChange={setQuery} />
      </div>
      {groups.map(
        (group) =>
          group.rows.length > 0 && (
            <Block key={group.title} title={group.title} count={group.rows.length}>
              <Card>
                <RepositoryOptions
                  rows={group.rows}
                  steps={scan?.steps}
                  chosenKeys={chosenKeys}
                  onToggle={toggle}
                />
              </Card>
            </Block>
          ),
      )}
      {visibleRows.length === 0 && (
        <p className="text-muted-foreground mt-6">{t('List.noResult')}</p>
      )}
    </Detail>
  )
}
