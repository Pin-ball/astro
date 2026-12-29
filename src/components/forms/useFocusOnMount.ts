import { ROW_SELECTOR } from '@src/components/list/useListShortcuts'
import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'

export function useFocusOnMount<Target extends HTMLElement>(): RefObject<Target | null> {
  const target = useRef<Target>(null)

  useEffect(() => {
    const isBrowsingList = document.activeElement?.matches(ROW_SELECTOR) ?? false
    if (!isBrowsingList) target.current?.focus()
  }, [])

  return target
}
