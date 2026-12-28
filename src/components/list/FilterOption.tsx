import { cn } from '@src/lib/cn'
import { Check } from 'lucide-react'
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
      <span
        className={cn(
          'border-ring grid size-4 shrink-0 place-items-center rounded-[5px] border-[1.5px] [&_svg]:size-3',
          isChosen && 'border-primary bg-primary text-primary-foreground',
        )}
      >
        {isChosen && <Check strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span className="text-muted-foreground text-[12.5px] tabular-nums">{count}</span>
    </OptionButton>
  )
}
