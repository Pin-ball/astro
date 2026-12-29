'use client'

import { Dialog } from '@base-ui/react/dialog'
import { Button } from '@src/components/ui/Button'
import { isShortcut } from '@src/lib/isShortcut'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

type Shortcut = {
  readonly keys: readonly string[]
  readonly action: 'move' | 'search' | 'close' | 'help'
}

const SHORTCUTS: readonly Shortcut[] = [
  { keys: ['j', 'k'], action: 'move' },
  { keys: ['/'], action: 'search' },
  { keys: ['Esc'], action: 'close' },
  { keys: ['?'], action: 'help' },
]

export function ShortcutsHelp() {
  const t = useTranslations('Shortcuts')
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    function openHelp(event: KeyboardEvent): void {
      if (event.key !== '?' || !isShortcut(event)) return

      event.preventDefault()
      setIsOpen(true)
    }

    document.addEventListener('keydown', openHelp)
    return () => document.removeEventListener('keydown', openHelp)
  }, [])

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup className="bg-popover shadow-popup fixed top-[14vh] left-1/2 z-50 w-[min(26rem,92vw)] -translate-x-1/2 rounded-[14px] border p-5 outline-none">
          <Dialog.Title className="text-[17px] font-semibold">{t('title')}</Dialog.Title>
          <dl className="my-3.5">
            {SHORTCUTS.map(({ keys, action }) => (
              <div key={action} className="grid grid-cols-[6rem_1fr] gap-4 py-1.75">
                <dt className="flex gap-1.25">
                  {keys.map((key) => (
                    <kbd
                      key={key}
                      className="text-muted-foreground min-w-4.5 rounded-[5px] border px-1.25 text-center font-sans text-[11px] leading-4.25 font-medium"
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
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
