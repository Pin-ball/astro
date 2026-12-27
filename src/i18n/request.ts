import { headers } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { preferredLocale } from './locale'
import { MESSAGES } from './messages'

export default getRequestConfig(async () => {
  const locale = preferredLocale((await headers()).get('accept-language') ?? '')
  return { locale, messages: MESSAGES[locale] }
})
