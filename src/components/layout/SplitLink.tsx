import Link from 'next/link'
import type { ComponentProps } from 'react'
import { useSplitNavigation } from './SplitNavigation'

type SplitLinkProps = Omit<ComponentProps<typeof Link>, 'href' | 'onNavigate'> & {
  readonly href: string
}

export function SplitLink({ href, ...props }: SplitLinkProps) {
  const { open } = useSplitNavigation()

  return (
    <Link
      href={href}
      onNavigate={(event) => {
        event.preventDefault()
        open(href)
      }}
      {...props}
    />
  )
}
