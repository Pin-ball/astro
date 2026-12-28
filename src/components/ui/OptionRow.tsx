import type { ComponentProps } from 'react'

export function OptionRow(props: Omit<ComponentProps<'span'>, 'className'>) {
  return (
    <span
      className="data-highlighted:bg-accent flex min-h-8.5 cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 text-[13.5px] outline-none data-disabled:cursor-default data-disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0"
      {...props}
    />
  )
}
