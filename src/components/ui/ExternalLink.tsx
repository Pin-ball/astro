import type { ReactNode } from 'react'

type ExternalLinkProps = {
  readonly href: string
  readonly children: ReactNode
}

export function ExternalLink({ href, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="decoration-ring underline-offset-3 hover:underline"
    >
      {children}
    </a>
  )
}
