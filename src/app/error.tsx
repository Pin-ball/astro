'use client'

import { HOME_PATH } from '@src/access/paths'
import { useTranslations } from 'next-intl'

export default function ErrorPage() {
  const t = useTranslations('ErrorPage')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-xl font-semibold">{t('title')}</h1>
      <a href={HOME_PATH} className="text-muted-foreground hover:text-foreground text-sm">
        {t('reload')}
      </a>
    </main>
  )
}
