import { FeedbackToolbar } from '@src/components/dev/FeedbackToolbar'
import { readPreferences } from '@src/preferences/readPreferences'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { connection } from 'next/server'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import type { ReactNode } from 'react'
import '@src/styles/globals.css'
import { TITLE_TEMPLATE } from './titleTemplate'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: 'Astro', template: TITLE_TEMPLATE },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection()
  const [locale, { ErrorPage }, { theme }] = await Promise.all([
    getLocale(),
    getMessages(),
    readPreferences(),
  ])

  return (
    <html lang={locale} data-theme={theme} className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider messages={{ ErrorPage }}>{children}</NextIntlClientProvider>
        <FeedbackToolbar />
      </body>
    </html>
  )
}
