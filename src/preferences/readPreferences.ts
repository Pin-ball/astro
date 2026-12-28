import 'server-only'
import type { Locale } from '@src/i18n/locale'
import { LOCALE_COOKIE, parseLocale } from '@src/i18n/locale'
import { cookies } from 'next/headers'
import type { Theme } from './theme'
import { parseTheme, THEME_COOKIE } from './theme'

export type Preferences = {
  readonly theme: Theme
  readonly locale: Locale | undefined
}

export async function readPreferences(): Promise<Preferences> {
  const cookieStore = await cookies()

  return {
    theme: parseTheme(cookieStore.get(THEME_COOKIE)?.value),
    locale: parseLocale(cookieStore.get(LOCALE_COOKIE)?.value),
  }
}
