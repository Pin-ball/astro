import { readPreferences } from '@src/preferences/readPreferences'
import { headers } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { preferredLocale } from './locale'
import { MESSAGES } from './messages'

export default getRequestConfig(async () => {
  const { locale: chosenLocale } = await readPreferences()
  const locale = chosenLocale ?? preferredLocale((await headers()).get('accept-language') ?? '')

  return { locale, messages: MESSAGES[locale], now: new Date() }
})
