import { cn } from '@src/lib/cn'
import type { ComponentProps } from 'react'

type TextInputProps = Omit<ComponentProps<'input'>, 'className'> & {
  readonly isTitle?: boolean
}

export function TextInput({ isTitle = false, ...props }: TextInputProps) {
  return (
    <input
      autoComplete="off"
      className={cn(
        'text-foreground placeholder:text-muted-foreground max-tablet:text-base h-full w-full min-w-0 flex-1 bg-transparent text-ellipsis outline-none',
        isTitle &&
          'max-tablet:text-2xl text-2xl font-semibold tracking-tight placeholder:font-normal',
      )}
      {...props}
    />
  )
}
