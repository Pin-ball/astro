import { requireOwner } from '@src/access/requireOwner'
import { NewProject } from '@src/components/projects/NewProject'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Projects')
  return { title: t('add') }
}

export default async function NewProjectPage() {
  await requireOwner()
  return <NewProject />
}
