import { Dialog } from '@base-ui/react/dialog'
import { cn } from '@src/lib/cn'
import type { ReactNode } from 'react'

type DialogPanelProps = {
  readonly label?: string
  readonly isOpen: boolean
  readonly className: string
  readonly onClose: () => void
  readonly children: ReactNode
}

export function DialogPanel({ label, isOpen, className, onClose, children }: DialogPanelProps) {
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(willBeOpen) => {
        if (!willBeOpen) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Popup
          aria-label={label}
          className={cn(
            'bg-popover shadow-popup fixed top-[14vh] left-1/2 z-50 -translate-x-1/2 rounded-[14px] border outline-none',
            className,
          )}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
