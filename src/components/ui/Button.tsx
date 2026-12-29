import { cn } from '@src/lib/cn'
import Link from 'next/link'
import type { ComponentProps } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

type ElementProps =
  | (Omit<ComponentProps<'button'>, 'className'> & { readonly href?: never })
  | (Omit<ComponentProps<typeof Link>, 'className' | 'href'> & { readonly href: string })

type ButtonProps = ElementProps & { readonly variant?: ButtonVariant }

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-primary bg-primary text-primary-foreground',
  secondary: 'bg-accent enabled:hover:border-ring [a]:hover:border-ring',
  ghost:
    'text-muted-foreground enabled:hover:bg-accent enabled:hover:text-foreground [a]:hover:bg-accent [a]:hover:text-foreground border-transparent px-2.5',
}

export function Button({ variant = 'secondary', ...props }: ButtonProps) {
  const className = cn(
    'inline-flex h-8.5 shrink-0 items-center gap-2 rounded-lg border px-3.5 font-medium whitespace-nowrap disabled:opacity-50 [&_svg]:size-3.75',
    VARIANT_CLASSES[variant],
  )

  if (props.href !== undefined) return <Link className={className} {...props} />

  return <button type="button" className={className} {...props} />
}
