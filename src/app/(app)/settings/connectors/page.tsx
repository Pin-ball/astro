import { loadConnections } from '@src/app/loaders'
import { ConnectorSettings } from '@src/components/settings/ConnectorSettings'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Settings')
  return { title: t('connectors') }
}

export default async function ConnectorsPage() {
  return <ConnectorSettings connections={await loadConnections()} />
}
