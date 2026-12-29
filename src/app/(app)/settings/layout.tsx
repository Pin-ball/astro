import { requireOwner } from '@src/access/requireOwner'
import { loadTrackedRepositories } from '@src/app/loaders'
import { SplitView } from '@src/components/layout/SplitView'
import { SettingsList } from '@src/components/settings/SettingsList'
import { readPreferences } from '@src/preferences/readPreferences'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Settings')
  return { title: t('title') }
}

export default async function SettingsLayout({ children }: LayoutProps<'/settings'>) {
  const { name } = await requireOwner()

  const [t, { theme }, trackedRepositories] = await Promise.all([
    getTranslations('Settings'),
    readPreferences(),
    loadTrackedRepositories(),
  ])

  return (
    <SplitView
      title={t('title')}
      list={
        <SettingsList
          theme={theme}
          repositoryCount={trackedRepositories.length}
          accountName={name}
        />
      }
    >
      {children}
    </SplitView>
  )
}
