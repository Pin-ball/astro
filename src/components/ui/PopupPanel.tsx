import { cn } from '@src/lib/cn'
import type { ComponentProps } from 'react'

export function PopupPanel({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'bg-popover shadow-popup max-h-(--available-height) rounded-xl border p-1.5 outline-none',
        className,
      )}
      {...props}
    />
  )
}
