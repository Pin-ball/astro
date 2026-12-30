import { cn } from '@src/lib/cn'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { TextTooltip } from './TextTooltip'

type ElementProps =
  | (Omit<ComponentProps<'button'>, 'aria-label'> & { readonly href?: never })
  | (Omit<ComponentProps<typeof Link>, 'aria-label' | 'href'> & { readonly href: string })

type IconButtonProps = ElementProps & {
  readonly label: string
  readonly detail?: string | undefined
  readonly isActive?: boolean
}

export function IconButton({
  label,
  detail,
  isActive = false,
  className,
  ...props
}: IconButtonProps) {
  const shared = {
    'aria-label': label,
    className: cn(
      'text-muted-foreground hover:bg-accent hover:text-foreground data-popup-open:bg-accent data-popup-open:text-foreground relative grid size-7.5 shrink-0 place-items-center rounded-md [&_svg]:size-4',
      isActive && 'text-foreground',
      className,
    ),
  }

  return (
    <TextTooltip label={label} detail={detail}>
      {props.href === undefined ? (
        <button type="button" {...shared} {...props} />
      ) : (
        <Link {...shared} {...props} />
      )}
    </TextTooltip>
  )
}
