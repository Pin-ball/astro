import { Toast } from '@base-ui/react/toast'
import type { ReactNode } from 'react'
import { toastManager } from './toastManager'

const TOAST_DURATION_MS = 5_000

function ToastList() {
  const { toasts } = Toast.useToastManager()

  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="bg-primary text-primary-foreground rounded-[10px] px-4 py-2.5 font-medium transition-opacity data-ending-style:opacity-0 data-limited:hidden data-starting-style:opacity-0"
    >
      <Toast.Content className="flex items-center gap-4">
        <Toast.Title />
        <Toast.Action className="underline underline-offset-3" />
      </Toast.Content>
    </Toast.Root>
  ))
}

export function Toasts({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={toastManager} timeout={TOAST_DURATION_MS} limit={1}>
      {children}
      <Toast.Portal>
        <Toast.Viewport className="fixed bottom-23 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 outline-none">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}
