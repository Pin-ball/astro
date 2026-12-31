import { isShortcut } from '@src/lib/isShortcut'
import { useEffect, useEffectEvent } from 'react'

function findTarget(key: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>('[data-shortcut]')].find(
    (element) =>
      element.getAttribute('data-shortcut') === key &&
      element.checkVisibility() &&
      element.closest('[inert]') === null &&
      !element.matches(':disabled'),
  )
}

export function useDetailShortcuts(onShowHelp: () => void): void {
  const followShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || !isShortcut(event)) return

    const target = findTarget(event.key)
    if (event.key === '?') onShowHelp()
    else if (target) target.click()
    else return

    event.preventDefault()
  })

  useEffect(() => {
    function listen(event: KeyboardEvent): void {
      followShortcut(event)
    }

    document.addEventListener('keydown', listen)
    return () => document.removeEventListener('keydown', listen)
  }, [])
}
