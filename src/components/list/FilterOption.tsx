import { CheckMark } from '@src/components/ui/CheckMark'
import { OptionButton } from './OptionButton'

type FilterOptionProps = {
  readonly label: string
  readonly count: number
  readonly isChosen: boolean
  readonly onToggle: () => void
}

export function FilterOption({ label, count, isChosen, onToggle }: FilterOptionProps) {
  return (
    <OptionButton aria-pressed={isChosen} disabled={count === 0 && !isChosen} onClick={onToggle}>
      <CheckMark isChecked={isChosen} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="text-muted-foreground text-[12.5px] tabular-nums">{count}</span>
    </OptionButton>
  )
}
