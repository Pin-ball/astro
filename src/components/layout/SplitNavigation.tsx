import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { createContext, startTransition, use, useOptimistic } from 'react'

type SplitNavigation = {
  readonly pendingHref: string | null
  readonly open: (href: string) => void
}

const SplitNavigationContext = createContext<SplitNavigation | undefined>(undefined)

export function useSplitNavigation(): SplitNavigation {
  const navigation = use(SplitNavigationContext)
  if (!navigation) throw new Error('useSplitNavigation needs a SplitNavigationProvider')

  return navigation
}

export function SplitNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pendingHref, setPendingHref] = useOptimistic<string | null>(null)

  function open(href: string): void {
    startTransition(() => {
      setPendingHref(href === pathname ? null : href)
      router.push(href)
    })
  }

  return <SplitNavigationContext value={{ pendingHref, open }}>{children}</SplitNavigationContext>
}
