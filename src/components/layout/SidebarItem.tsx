import { TextTooltip } from '@src/components/ui/TextTooltip'
import { cn } from '@src/lib/cn'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useIsSidebarOpen } from './useIsSidebarOpen'

type SidebarItemProps = {
  readonly href?: string
  readonly label: string
  readonly hint?: string | undefined
  readonly badge?: ReactNode
  readonly icon: ReactNode
  readonly isDisabled?: boolean
  readonly onClick?: () => void
}

export function SidebarItem({
  href,
  label,
  hint,
  badge,
  icon,
  isDisabled = false,
  onClick,
}: SidebarItemProps) {
  const isSidebarOpen = useIsSidebarOpen()
  const pathname = usePathname()
  const isCurrent = pathname === href || pathname.startsWith(`${href}/`)
  const className =
    'text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground flex h-9 items-center gap-2.75 rounded-lg px-2.5 max-tablet:w-9 overflow-hidden [&_svg]:size-4 [&_svg]:shrink-0'

  const content = (
    <>
      {icon}
      <span className="shrink-0">{label}</span>
      {(badge || hint) && (
        <span className="ml-auto flex shrink-0 text-xs font-normal whitespace-nowrap">
          {badge || hint}
        </span>
      )}
    </>
  )

  return (
    <TextTooltip label={label} detail={hint} side="right" isHiddenOnDesktop={isSidebarOpen}>
      {href === undefined ? (
        <button
          type="button"
          aria-disabled={isDisabled}
          className={cn(className, 'tablet:w-full')}
          onClick={isDisabled ? undefined : onClick}
        >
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
