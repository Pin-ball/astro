import { TextTooltip } from '@src/components/ui/TextTooltip'
import { cn } from '@src/lib/cn'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

type SidebarItemProps = {
  readonly href?: string
  readonly label: string
  readonly hint?: string | undefined
  readonly icon: ReactNode
  readonly isDisabled?: boolean
  readonly onClick?: () => void
}

export function SidebarItem({
  href,
  label,
  hint,
  icon,
  isDisabled = false,
  onClick,
}: SidebarItemProps) {
  const pathname = usePathname()
  const isCurrent = pathname === href || pathname.startsWith(`${href}/`)
  const className =
    'text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground flex h-9 items-center gap-2.75 rounded-lg px-2.5 max-desktop:w-11 max-desktop:justify-center max-desktop:px-0 max-tablet:w-9 [&_svg]:size-4 [&_svg]:shrink-0'

  const content = (
    <>
      {icon}
      <span className="max-desktop:sr-only">{label}</span>
      {hint && (
        <span className="max-desktop:sr-only ml-auto text-xs font-normal whitespace-nowrap">
          {hint}
        </span>
      )}
    </>
  )

  return (
    <TextTooltip label={label} detail={hint} replacesHiddenLabel>
      {href === undefined ? (
        <button
          type={onClick || isDisabled ? 'button' : 'submit'}
          aria-disabled={isDisabled}
          className={cn(className, 'desktop:w-full')}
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
