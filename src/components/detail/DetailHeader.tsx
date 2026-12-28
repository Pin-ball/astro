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
      <div className="flex min-h-13 flex-wrap items-center gap-3.5">
        {tile}
        <div className="min-w-0 flex-1 @max-[600px]:flex-[1_1_calc(100%-4rem)]">
          <h1 className="text-2xl leading-7.5 font-semibold tracking-tight wrap-anywhere @max-[600px]:text-[21px]">
            {title}
          </h1>
          <div className="text-muted-foreground">{subtitle}</div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {facts && (
        <div className="text-muted-foreground mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 pl-15.5 text-[13px] empty:hidden @max-[600px]:pl-0">
          {facts}
        </div>
      )}
    </header>
  )
}
