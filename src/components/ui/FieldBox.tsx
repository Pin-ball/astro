import { cn } from '@src/lib/cn'
import type { ComponentProps } from 'react'

type FieldBoxProps = ComponentProps<'div'> & {
  readonly isTitle?: boolean
}

export function FieldBox({ isTitle = false, className, ...props }: FieldBoxProps) {
  return (
    <div
      className={cn(
        'bg-hover text-muted-foreground focus-within:ring-ring flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-[13px] focus-within:ring-1 [&_svg]:size-3.75 [&_svg]:shrink-0',
        isTitle && 'h-10',
        className,
      )}
      {...props}
    />
  )
}
