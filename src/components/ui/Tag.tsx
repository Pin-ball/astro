import type { ReactNode } from 'react'

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="bg-accent inline-flex h-4.75 min-w-5 shrink-0 items-center justify-center rounded-[5px] px-1.5 text-xs font-medium whitespace-nowrap tabular-nums">
      {children}
    </span>
  )
}
