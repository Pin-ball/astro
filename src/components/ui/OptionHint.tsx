import type { ReactNode } from 'react'

export function OptionHint({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground ml-auto truncate pl-4 text-[13px]">{children}</span>
}
