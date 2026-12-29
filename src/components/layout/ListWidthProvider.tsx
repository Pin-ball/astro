'use client'

import type { ReactNode } from 'react'
import { createContext, use, useState } from 'react'

type ListWidth = {
  readonly width: number | null
  readonly setWidth: (width: number | null) => void
}

const ListWidthContext = createContext<ListWidth | undefined>(undefined)

export function useListWidth(): ListWidth {
  const listWidth = use(ListWidthContext)
  if (!listWidth) throw new Error('useListWidth needs a ListWidthProvider')

  return listWidth
}

type ListWidthProviderProps = {
  readonly initialWidth: number | null
  readonly children: ReactNode
}

export function ListWidthProvider({ initialWidth, children }: ListWidthProviderProps) {
  const [width, setWidth] = useState(initialWidth)

  return <ListWidthContext value={{ width, setWidth }}>{children}</ListWidthContext>
}
