const TYPING_SELECTOR =
  'input, textarea, [role="combobox"], [role="dialog"], [role="menu"], [role="listbox"]'

export function isShortcut(event: KeyboardEvent): boolean {
  const isTyping = event.target instanceof Element && event.target.closest(TYPING_SELECTOR) !== null

  return !(isTyping || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented)
}
