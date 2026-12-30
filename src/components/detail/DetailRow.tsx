import { CardRow } from '@src/components/detail/CardRow'
import { ExternalLink } from '@src/components/ui/ExternalLink'
import { Tile } from '@src/components/ui/Tile'
import type { ReactNode } from 'react'

type DetailRowProps = {
  readonly icon: ReactNode
  readonly title: string
  readonly detail: string
  readonly url?: string | undefined
  readonly children?: ReactNode
}

export function DetailRow({ icon, title, detail, url, children }: DetailRowProps) {
  return (
    <CardRow>
      <Tile>{icon}</Tile>
      <span className="min-w-0 flex-1">
        <span className="block font-medium wrap-anywhere">
          {url ? <ExternalLink href={url}>{title}</ExternalLink> : title}
        </span>
        <span className="text-muted-foreground block truncate text-[13px]">{detail}</span>
      </span>
      {children}
    </CardRow>
  )
}
