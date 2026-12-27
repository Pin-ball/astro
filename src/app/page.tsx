import type { DatabaseStatus } from '@src/db/readDatabaseStatus'
import { readDatabaseStatus } from '@src/db/readDatabaseStatus'
import { database } from '@src/db/server'
import { connection } from 'next/server'

function describeStatus(status: DatabaseStatus): string {
  switch (status.state) {
    case 'unconfigured':
      return 'Non configurée : DATABASE_URL est absente du fichier .env'
    case 'failed':
      return `Connexion impossible (${status.code})`
    case 'ready':
      return `Connectée, PostgreSQL ${status.version}`
  }
}

export default async function HomePage() {
  await connection()
  const status = await readDatabaseStatus(database)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Astro</h1>
      <section className="bg-card text-card-foreground rounded-lg border px-6 py-4">
        <h2 className="text-muted-foreground text-sm">Base de données</h2>
        <p>{describeStatus(status)}</p>
      </section>
    </main>
  )
}
