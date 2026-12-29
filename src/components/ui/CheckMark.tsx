import { cn } from '@src/lib/cn'
import { Check } from 'lucide-react'

export function CheckMark({ isChecked }: { isChecked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'border-ring grid size-4 shrink-0 place-items-center rounded-[5px] border-[1.5px] [&_svg]:size-3',
        isChecked && 'border-primary bg-primary text-primary-foreground',
      )}
    >
      {isChecked && <Check strokeWidth={3} />}
    </span>
  )
}
