import { cn } from '@src/lib/cn'
import Link from 'next/link'
import type { ComponentProps } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

type ElementProps =
  | (Omit<ComponentProps<'button'>, 'className'> & { readonly href?: never })
  | (Omit<ComponentProps<typeof Link>, 'className' | 'href'> & { readonly href: string })

type ButtonSize = 'medium' | 'large'

type ButtonProps = ElementProps & {
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  medium: 'h-8.5 px-3.5',
  large: 'h-11 px-6 text-[15px]',
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-primary bg-primary text-primary-foreground',
  secondary: 'bg-accent enabled:hover:border-ring [a]:hover:border-ring',
  ghost:
    'text-muted-foreground enabled:hover:bg-accent enabled:hover:text-foreground [a]:hover:bg-accent [a]:hover:text-foreground border-transparent',
}

export function Button({ variant = 'secondary', size = 'medium', ...props }: ButtonProps) {
  const className = cn(
    'inline-flex shrink-0 items-center gap-2 rounded-lg border font-medium whitespace-nowrap disabled:opacity-50 [&_svg]:size-3.75',
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    variant === 'ghost' && size === 'medium' && 'px-2.5',
  )

  if (props.href !== undefined) return <Link className={className} {...props} />

  return <button type="button" className={className} {...props} />
}
