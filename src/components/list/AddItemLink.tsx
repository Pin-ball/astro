import { SplitLink } from '@src/components/layout/SplitLink'
import { TextTooltip } from '@src/components/ui/TextTooltip'
import { Plus } from 'lucide-react'

type AddItemLinkProps = {
  readonly href: string
  readonly label: string
}

export function AddItemLink({ href, label }: AddItemLinkProps) {
  return (
    <TextTooltip label={label}>
      <SplitLink
        href={href}
        aria-label={label}
        className="bg-hover text-muted-foreground hover:bg-accent hover:text-foreground grid size-9 shrink-0 place-items-center rounded-[9px]"
      >
        <Plus className="size-4" />
      </SplitLink>
    </TextTooltip>
  )
}
