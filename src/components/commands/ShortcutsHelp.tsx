import { Dialog } from '@base-ui/react/dialog'
import { Button } from '@src/components/ui/Button'
import { DialogPanel } from '@src/components/ui/DialogPanel'
import { useTranslations } from 'next-intl'

type Shortcut = {
  readonly keys: readonly string[]
  readonly action:
    | 'palette'
    | 'move'
    | 'search'
    | 'copy'
    | 'openPlatform'
    | 'handle'
    | 'setAside'
    | 'close'
    | 'help'
}

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['Ctrl', 'K'], action: 'palette' },
  { keys: ['j', 'k'], action: 'move' },
  { keys: ['/'], action: 'search' },
  { keys: ['c'], action: 'copy' },
  { keys: ['o'], action: 'openPlatform' },
  { keys: ['e'], action: 'handle' },
  { keys: ['s'], action: 'setAside' },
  { keys: ['Esc'], action: 'close' },
  { keys: ['?'], action: 'help' },
]

type ShortcutsHelpProps = {
  readonly isOpen: boolean
  readonly onClose: () => void
}

export function ShortcutsHelp({ isOpen, onClose }: ShortcutsHelpProps) {
  const t = useTranslations('Shortcuts')

  return (
    <DialogPanel isOpen={isOpen} onClose={onClose} className="w-[min(26rem,92vw)] p-5">
      <Dialog.Title className="text-[17px] font-semibold">{t('title')}</Dialog.Title>
      <dl className="my-3.5">
        {SHORTCUTS.map(({ keys, action }) => (
          <div key={action} className="grid grid-cols-[6rem_1fr] gap-4 py-1.75">
            <dt className="flex items-center gap-1.25">
              {keys.map((key) => (
                <kbd
                  key={key}
                  className="text-muted-foreground min-w-4.5 shrink-0 rounded-[5px] border px-1.25 text-center font-sans text-[11px] leading-4.25 font-medium"
                >
                  {key}
                </kbd>
              ))}
            </dt>
            <dd>{t(action)}</dd>
          </div>
        ))}
      </dl>
      <Dialog.Close render={<Button />}>{t('dismiss')}</Dialog.Close>
    </DialogPanel>
  )
}
