import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import { connection } from 'next/server'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages } from 'next-intl/server'
import type { ReactNode } from 'react'
import '@src/styles/globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: { default: 'Astro', template: '%s · Astro' },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection()
  const locale = await getLocale()
  const { ErrorPage } = await getMessages()

  return (
    <html lang={locale} className={geist.variable}>
      <body className="min-h-dvh antialiased">
        <NextIntlClientProvider messages={{ ErrorPage }}>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
