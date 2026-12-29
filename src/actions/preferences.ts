'use server'

import { requireOwner } from '@src/access/requireOwner'
import { LOCALE_COOKIE, LOCALES } from '@src/i18n/locale'
import { SIDEBAR_COOKIE, SIDEBAR_STATES } from '@src/preferences/sidebar'
import { THEME_COOKIE, THEMES } from '@src/preferences/theme'
import { cookies } from 'next/headers'
import { z } from 'zod'

const YEAR_S = 365 * 24 * 60 * 60

const THEME = z.enum(THEMES)
const SIDEBAR = z.enum(SIDEBAR_STATES)
const LOCALE = z.enum(LOCALES)

async function rememberChoice(name: string, value: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(name, value, { path: '/', maxAge: YEAR_S, httpOnly: true, sameSite: 'lax' })
}

export async function chooseTheme(input: z.input<typeof THEME>): Promise<void> {
  await requireOwner()
  await rememberChoice(THEME_COOKIE, THEME.parse(input))
}

export async function chooseSidebar(input: z.input<typeof SIDEBAR>): Promise<void> {
  await requireOwner()
  await rememberChoice(SIDEBAR_COOKIE, SIDEBAR.parse(input))
}

export async function chooseLocale(input: z.input<typeof LOCALE>): Promise<void> {
  await requireOwner()
  await rememberChoice(LOCALE_COOKIE, LOCALE.parse(input))
}

export async function followBrowserLocale(): Promise<void> {
  await requireOwner()

  const cookieStore = await cookies()
  cookieStore.delete(LOCALE_COOKIE)
}
