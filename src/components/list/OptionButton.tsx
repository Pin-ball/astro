import { OptionRow } from '@src/components/ui/OptionRow'
import type { ComponentProps } from 'react'

type OptionButtonProps = Omit<ComponentProps<'button'>, 'className' | 'type'>

export function OptionButton({ children, ...props }: OptionButtonProps) {
  return (
    <button
      type="button"
      className="enabled:hover:bg-accent focus-visible:bg-accent block w-full rounded-[7px] text-left outline-none disabled:opacity-40"
      {...props}
    >
      <OptionRow>{children}</OptionRow>
    </button>
  )
}
