import { requireOwner } from '@src/access/requireOwner'
import { AccountSettings } from '@src/components/settings/AccountSettings'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Settings')
  return { title: t('account') }
}

export default async function AccountPage() {
  return <AccountSettings {...(await requireOwner())} />
}
