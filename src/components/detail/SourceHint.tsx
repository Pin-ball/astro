import { Popover } from '@base-ui/react/popover'
import { Info } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function SourceHint({ source }: { source: string }) {
  const t = useTranslations('Actions')

  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={200}
        aria-label={t('source')}
        className="text-muted-foreground hover:text-foreground data-popup-open:text-foreground -ml-1 grid size-6 shrink-0 place-items-center rounded-md opacity-60 hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
      >
        <Info className="size-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="start" sideOffset={6} className="z-50">
          <Popover.Popup
            aria-label={t('source')}
            className="bg-popover shadow-popup max-w-75 rounded-lg border px-2.75 py-1.75 text-xs"
          >
            <Popover.Description>{source}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
