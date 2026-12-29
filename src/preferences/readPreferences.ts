import 'server-only'
import type { Locale } from '@src/i18n/locale'
import { LOCALE_COOKIE, parseLocale } from '@src/i18n/locale'
import { cookies } from 'next/headers'
import type { SidebarState } from './sidebar'
import { parseSidebar, SIDEBAR_COOKIE } from './sidebar'
import type { Theme } from './theme'
import { parseTheme, THEME_COOKIE } from './theme'

export type Preferences = {
  readonly theme: Theme
  readonly sidebar: SidebarState
  readonly locale: Locale | undefined
}

export async function readPreferences(): Promise<Preferences> {
  const cookieStore = await cookies()

  return {
    theme: parseTheme(cookieStore.get(THEME_COOKIE)?.value),
    sidebar: parseSidebar(cookieStore.get(SIDEBAR_COOKIE)?.value),
    locale: parseLocale(cookieStore.get(LOCALE_COOKIE)?.value),
  }
}
