'use client'

import type { ReactNode } from 'react'
import { createContext, use, useEffect, useState } from 'react'
import { CommandPalette } from './CommandPalette'
import type { CommandSearchProps } from './CommandSearch'
import { ShortcutsHelp } from './ShortcutsHelp'
import { useDetailShortcuts } from './useDetailShortcuts'

type OpenDialog = 'palette' | 'shortcuts' | null

type CommandProviderProps = Omit<CommandSearchProps, 'onClose'> & { readonly children: ReactNode }

const OpenPaletteContext = createContext<(() => void) | undefined>(undefined)

export function useOpenPalette(): () => void {
  const openPalette = use(OpenPaletteContext)
  if (!openPalette) throw new Error('useOpenPalette needs a CommandProvider')

  return openPalette
}

export function CommandProvider({ children, ...content }: CommandProviderProps) {
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null)
  useDetailShortcuts(() => setOpenDialog('shortcuts'))

  useEffect(() => {
    function togglePalette(event: KeyboardEvent): void {
      const isPaletteKey = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
      if (!isPaletteKey || event.key.toLowerCase() !== 'k') return

      event.preventDefault()
      if (event.repeat) return

      setOpenDialog((current) => (current === 'palette' ? null : 'palette'))
    }

    document.addEventListener('keydown', togglePalette)
    return () => document.removeEventListener('keydown', togglePalette)
  }, [])

  function close(): void {
    setOpenDialog(null)
  }

  return (
    <OpenPaletteContext value={() => setOpenDialog('palette')}>
      {children}
      <CommandPalette isOpen={openDialog === 'palette'} onClose={close} {...content} />
      <ShortcutsHelp isOpen={openDialog === 'shortcuts'} onClose={close} />
    </OpenPaletteContext>
  )
}
