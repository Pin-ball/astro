import { chooseRepositories } from '@src/actions/scans'
import { useRequest } from '@src/components/forms/useRequest'
import { useScanning } from '@src/components/scanning/ScanProvider'
import type { RepositoryRow } from '@src/domain/repositoryOffer'
import { listChosenKeys } from '@src/domain/repositoryOffer'
import { useState } from 'react'

export function useRepositoryChoice(rows: readonly RepositoryRow[]) {
  const { follow } = useScanning()
  const { send, isPending } = useRequest()
  const [decisions, setDecisions] = useState<ReadonlyMap<string, boolean>>(new Map())

  const chosenKeys = listChosenKeys(rows, decisions)
  const chosenRows = rows.filter(({ key }) => chosenKeys.has(key))

  function choose(keys: readonly string[], isChosen: boolean): void {
    setDecisions((current) => {
      const next = new Map(current)
      for (const key of keys) next.set(key, isChosen)

      return next
    })
  }

  function save(): void {
    const readRows = rows.filter(({ availability }) => availability !== 'unread')
    const readPlatforms = new Set(readRows.map(({ platform }) => platform))
    const choices = [...readPlatforms].map((platform) => ({
      platform,
      externalIds: chosenRows
        .filter((row) => row.platform === platform)
        .map(({ externalId }) => externalId),
    }))

    send(() => chooseRepositories(choices), { onDone: follow })
  }

  return {
    chosenKeys,
    chosenRows,
    isPending,
    choose,
    toggle: (key: string): void => choose([key], !chosenKeys.has(key)),
    reset: (): void => setDecisions(new Map()),
    save,
  }
}
