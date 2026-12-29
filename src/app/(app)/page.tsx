import { requireOwner } from '@src/access/requireOwner'
import { needsWelcome } from '@src/app/loaders'
import { PATHS } from '@src/paths'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  await requireOwner()
  redirect((await needsWelcome()) ? PATHS.welcome : PATHS.projects.list)
}
