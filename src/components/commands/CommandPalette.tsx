import { DialogPanel } from '@src/components/ui/DialogPanel'
import { useTranslations } from 'next-intl'
import type { CommandSearchProps } from './CommandSearch'
import { CommandSearch } from './CommandSearch'

type CommandPaletteProps = CommandSearchProps & { readonly isOpen: boolean }

export function CommandPalette({ isOpen, ...context }: CommandPaletteProps) {
  const t = useTranslations('Search')

  return (
    <DialogPanel
      label={t('title')}
      isOpen={isOpen}
      onClose={context.onClose}
      className="w-[min(35rem,92vw)] overflow-hidden"
    >
      <CommandSearch {...context} />
    </DialogPanel>
  )
}
