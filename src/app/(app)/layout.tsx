import { requireOwner } from '@src/access/requireOwner'
import { AppProviders } from '@src/app/AppProviders'
import { loadTrackedRepositories } from '@src/app/loaders'
import { AppFrame } from '@src/components/layout/AppFrame'
import { ShortcutsHelp } from '@src/components/layout/ShortcutsHelp'
import { Sidebar } from '@src/components/layout/Sidebar'
import { ScanButton } from '@src/components/scanning/ScanButton'
import { readPreferences } from '@src/preferences/readPreferences'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  await requireOwner()
  const [trackedRepositories, { sidebar }] = await Promise.all([
    loadTrackedRepositories(),
    readPreferences(),
  ])

  return (
    <AppProviders>
      <AppFrame
        initialSidebar={sidebar}
        sidebar={
          <Sidebar scanButton={<ScanButton hasRepositories={trackedRepositories.length > 0} />} />
        }
      >
        {children}
      </AppFrame>
      <ShortcutsHelp />
    </AppProviders>
  )
}
