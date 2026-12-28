import { requireOwner } from '@src/access/requireOwner'
import { PATHS } from '@src/paths'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  await requireOwner()
  redirect(PATHS.projects.list)
}
