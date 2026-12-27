import { signOut } from '@src/access/actions'
import { requireOwner } from '@src/access/requireOwner'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { database } from '@src/db/server'
import { getTranslations } from 'next-intl/server'

async function DatabaseSummary() {
  const t = await getTranslations('Home')
  const status = await readDatabaseStatus(database)

  switch (status.state) {
    case 'unconfigured':
      return t('databaseUnconfigured')
    case 'failed':
      return t('databaseFailed', { code: status.code })
    case 'ready':
      return t('databaseReady', { version: status.version })
  }
}

export default async function HomePage() {
  await requireOwner()
  const t = await getTranslations('Home')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Astro</h1>
      <section className="bg-card text-card-foreground rounded-lg border px-6 py-4">
        <h2 className="text-muted-foreground text-sm">{t('database')}</h2>
        <p>
          <DatabaseSummary />
        </p>
      </section>
      <form action={signOut}>
        <button
          type="submit"
          className="text-muted-foreground hover:text-foreground focus-visible:outline-ring cursor-pointer rounded-md px-2 py-1 text-sm focus-visible:outline-2"
        >
          {t('signOut')}
        </button>
      </form>
    </main>
  )
}
