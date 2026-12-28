import { PATHS } from '@src/paths'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('NotFound')
  return { title: t('title') }
}

export default async function NotFoundPage() {
  const t = await getTranslations('NotFound')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <Link href={PATHS.home} className="text-muted-foreground hover:text-foreground text-sm">
        {t('home')}
      </Link>
    </main>
  )
}
