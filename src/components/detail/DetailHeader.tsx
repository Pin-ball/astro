import type { ReactNode } from 'react'

type DetailHeaderProps = {
  readonly tile: ReactNode
  readonly title: string
  readonly subtitle?: ReactNode
  readonly actions?: ReactNode
  readonly facts?: ReactNode
}

export function DetailHeader({ tile, title, subtitle, actions, facts }: DetailHeaderProps) {
  return (
    <header>
      <div className="flex min-h-13 flex-wrap items-start gap-3.5">
        {tile}
        <div className="flex min-h-12 min-w-0 flex-1 flex-col justify-center">
          <h1 className="text-2xl leading-7.5 font-semibold tracking-tight wrap-anywhere @max-[600px]:text-[21px]">
            {title}
          </h1>
          <div className="text-muted-foreground">{subtitle}</div>
        </div>
        {actions && <div className="flex min-h-12 items-center gap-0.5">{actions}</div>}
      </div>
      {facts && (
        <div className="text-muted-foreground mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 pl-15.5 text-[13px] empty:hidden @max-[600px]:pl-0">
          {facts}
        </div>
      )}
    </header>
  )
}
