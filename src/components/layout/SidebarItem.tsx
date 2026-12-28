import { cn } from '@src/lib/cn'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { TextTooltip } from '../ui/TextTooltip'

type SidebarItemProps = {
  readonly href?: string
  readonly label: string
  readonly icon: ReactNode
}

export function SidebarItem({ href, label, icon }: SidebarItemProps) {
  const pathname = usePathname()
  const isCurrent = pathname === href || pathname.startsWith(`${href}/`)
  const className =
    'text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground flex h-9 items-center gap-2.75 rounded-lg px-2.5 max-desktop:w-11 max-desktop:justify-center max-desktop:px-0 max-tablet:w-9 [&_svg]:size-4 [&_svg]:shrink-0'

  const content = (
    <>
      {icon}
      <span className="max-desktop:sr-only">{label}</span>
    </>
  )

  return (
    <TextTooltip label={label} replacesHiddenLabel>
      {href === undefined ? (
        <button type="submit" className={cn(className, 'desktop:w-full')}>
          {content}
        </button>
      ) : (
        <Link href={href} aria-current={isCurrent ? 'page' : undefined} className={className}>
          {content}
        </Link>
      )}
    </TextTooltip>
  )
}
