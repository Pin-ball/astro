import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'

export function useFocusOnClose<Target extends HTMLElement>(
  isOpen: boolean,
): RefObject<Target | null> {
  const target = useRef<Target>(null)
  const wasOpen = useRef(isOpen)

  useEffect(() => {
    const isFocusLost = document.activeElement === document.body
    if (wasOpen.current && !isOpen && isFocusLost) target.current?.focus()

    wasOpen.current = isOpen
  }, [isOpen])

  return target
}
