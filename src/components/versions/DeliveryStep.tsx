import type { ReactNode } from 'react'

type DeliveryStepProps = {
  readonly icon: ReactNode
  readonly label: string
  readonly hint?: ReactNode
  readonly children: ReactNode
}

export function DeliveryStep({ icon, label, hint, children }: DeliveryStepProps) {
  return (
    <li className="flex min-h-11 min-w-0 flex-auto items-center gap-2 px-3.5 py-2 text-[13px]">
      <span className="text-muted-foreground flex shrink-0 items-center gap-2 [&>svg]:size-3.75">
        {icon}
        {label}
      </span>
      <span className="flex min-w-0 items-center font-medium wrap-anywhere">{children}</span>
      {hint}
    </li>
  )
}
