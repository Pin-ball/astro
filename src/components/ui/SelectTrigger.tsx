import { Select } from '@base-ui/react/select'
import { cn } from '@src/lib/cn'
import type { ReactNode, Ref } from 'react'
import { FieldBox } from './FieldBox'

type SelectTriggerProps = {
  readonly label: string
  readonly errorId: string | undefined
  readonly className?: string
  readonly ref?: Ref<HTMLDivElement> | undefined
  readonly children: ReactNode
}

export function SelectTrigger({ label, errorId, className, ref, children }: SelectTriggerProps) {
  return (
    <Select.Trigger
      nativeButton={false}
      aria-label={label}
      aria-invalid={errorId !== undefined}
      aria-describedby={errorId}
      render={
        <FieldBox ref={ref} className={cn('hover:bg-accent w-fit cursor-pointer', className)} />
      }
    >
      {children}
    </Select.Trigger>
  )
}
