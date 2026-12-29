import { Logo } from '@src/components/layout/Logo'
import type { ReactNode, Ref } from 'react'

type WelcomeScreenProps = {
  readonly title: string
  readonly titleRef?: Ref<HTMLHeadingElement>
  readonly subtitle: ReactNode
  readonly footer: ReactNode
  readonly children: ReactNode
}

export function WelcomeScreen({ title, titleRef, subtitle, footer, children }: WelcomeScreenProps) {
  return (
    <div className="@container flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="max-tablet:px-4 max-tablet:pt-6 mx-auto max-w-180 px-8 pt-14 pb-12">
          <p className="mb-8 flex items-center gap-2.5 font-semibold">
            <Logo />
            Astro
          </p>
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="text-2xl leading-7.5 font-semibold tracking-tight outline-none"
          >
            {title}
          </h1>
          <div className="text-muted-foreground mt-1.5">{subtitle}</div>
          {children}
        </div>
      </div>
      <footer className="border-t">
        <div className="max-tablet:px-4 mx-auto flex max-w-180 flex-wrap items-center justify-center gap-2 px-8 py-4">
          {footer}
        </div>
      </footer>
    </div>
  )
}
