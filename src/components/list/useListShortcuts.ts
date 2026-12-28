import { isShortcut } from '@src/lib/isShortcut'
import type { RefObject } from 'react'
import { useEffect } from 'react'

export const ROW_SELECTOR = 'a[data-row]'

function moveBy(list: HTMLElement, step: 1 | -1): void {
  const rows = [...list.querySelectorAll<HTMLAnchorElement>(ROW_SELECTOR)]
  const focusedIndex = rows.findIndex((row) => row.matches(':focus'))
  const currentIndex =
    focusedIndex >= 0
      ? focusedIndex
      : rows.findIndex((row) => row.matches('[aria-current="true"], [data-default]'))

  const nextRow = currentIndex < 0 ? rows[0] : rows[currentIndex + step]
  nextRow?.focus()
  nextRow?.click()
}

export function useListShortcuts(
  listRef: RefObject<HTMLElement | null>,
  searchRef: RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    function followShortcut(event: KeyboardEvent): void {
      const list = listRef.current
      if (!list?.checkVisibility() || !isShortcut(event)) return

      const isOnRow = event.target instanceof Element && event.target.matches(ROW_SELECTOR)
      const key = isOnRow ? event.key.replace('ArrowDown', 'j').replace('ArrowUp', 'k') : event.key

      if (key === 'j') moveBy(list, 1)
      else if (key === 'k') moveBy(list, -1)
      else if (key === '/') searchRef.current?.select()
      else return

      event.preventDefault()
    }

    document.addEventListener('keydown', followShortcut)
    return () => document.removeEventListener('keydown', followShortcut)
  }, [listRef, searchRef])
}
