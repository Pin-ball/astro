import type { ReactNode } from 'react'

export function LinkBranches({ children }: { children: ReactNode }) {
  return <ul className="px-5 pb-3 text-[13px]">{children}</ul>
}
