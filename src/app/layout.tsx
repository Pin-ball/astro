import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import type { ReactNode } from 'react'
import '@src/styles/globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: 'Astro',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={geist.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  )
}
