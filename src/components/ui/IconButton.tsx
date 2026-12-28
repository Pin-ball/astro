import { cn } from '@src/lib/cn'
import type { ComponentProps } from 'react'
import { TextTooltip } from './TextTooltip'

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label'> & {
  readonly label: string
  readonly detail?: string | undefined
}

export function IconButton({ label, detail, className, ...props }: IconButtonProps) {
  return (
    <TextTooltip label={label} detail={detail}>
      <button
        type="button"
        aria-label={label}
        className={cn(
          'text-muted-foreground hover:bg-accent hover:text-foreground data-popup-open:bg-accent data-popup-open:text-foreground relative grid size-7.5 shrink-0 place-items-center rounded-md [&_svg]:size-4',
          className,
        )}
        {...props}
      />
    </TextTooltip>
  )
}
