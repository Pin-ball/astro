import type { ReactNode } from 'react'
import { TextTooltip } from './TextTooltip'

type IconCountProps = {
  readonly icon: ReactNode
  readonly count: number
  readonly label: string
}

export function IconCount({ icon, count, label }: IconCountProps) {
  return (
    <TextTooltip label={label}>
      <span className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-[13px] tabular-nums [&_svg]:size-3.5">
        <span aria-hidden="true" className="contents">
          {icon}
          {count}
        </span>
        <span className="sr-only">{label}</span>
      </span>
    </TextTooltip>
  )
}
