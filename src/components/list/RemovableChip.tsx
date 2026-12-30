import { X } from 'lucide-react'
import type { ReactNode } from 'react'

type RemovableChipProps = {
  readonly label: string
  readonly removeLabel: string
  readonly icon?: ReactNode
  readonly onRemove: () => void
}

export function RemovableChip({ label, removeLabel, icon, onRemove }: RemovableChipProps) {
  return (
    <button
      type="button"
      aria-label={removeLabel}
      className="bg-accent hover:bg-border flex h-6.5 max-w-full items-center gap-1.5 rounded-[7px] px-2.5 [&_svg]:size-3.25 [&_svg]:shrink-0"
      onClick={onRemove}
    >
      {icon}
      <span className="truncate">{label}</span>
      <X className="text-muted-foreground" />
    </button>
  )
}
