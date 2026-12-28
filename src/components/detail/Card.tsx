import type { ReactNode } from 'react'

export function Card({ children }: { children: ReactNode }) {
  return (
    <ul className="bg-card divide-divider divide-y overflow-hidden rounded-xl border">
      {children}
    </ul>
  )
}
