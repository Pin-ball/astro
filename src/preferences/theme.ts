const DEFAULT_THEME = 'dark'

export const THEMES = [DEFAULT_THEME, 'light', 'system'] as const

export type Theme = (typeof THEMES)[number]

export const THEME_COOKIE = 'theme'

export function parseTheme(value: string | undefined): Theme {
  return THEMES.find((theme) => theme === value) ?? DEFAULT_THEME
}
