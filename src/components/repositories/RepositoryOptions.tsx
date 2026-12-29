import { useAge } from '@src/components/ui/useAge'
import type { RepositoryRow } from '@src/domain/repositoryOffer'
import type { ScanStep } from '@src/domain/scan'
import { RepositoryOption } from './RepositoryOption'

type RepositoryOptionsProps = {
  readonly rows: readonly RepositoryRow[]
  readonly steps?: readonly ScanStep[] | undefined
  readonly chosenKeys: ReadonlySet<string>
  readonly onToggle: (key: string) => void
}

export function RepositoryOptions({ rows, steps, chosenKeys, onToggle }: RepositoryOptionsProps) {
  const ageOf = useAge('long')

  return rows.map((row) => (
    <RepositoryOption
      key={row.key}
      row={row}
      step={steps?.find(({ repositoryId }) => repositoryId === row.repositoryId)}
      isChosen={chosenKeys.has(row.key)}
      ageOf={ageOf}
      onToggle={() => onToggle(row.key)}
    />
  ))
}
