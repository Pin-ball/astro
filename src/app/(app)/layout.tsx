import { requireOwner } from '@src/access/requireOwner'
import { AppProviders } from '@src/app/AppProviders'
import { loadTrackedRepositories } from '@src/app/loaders'
import { ShortcutsHelp } from '@src/components/layout/ShortcutsHelp'
import { Sidebar } from '@src/components/layout/Sidebar'
import { ScanButton } from '@src/components/scanning/ScanButton'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  await requireOwner()
  const trackedRepositories = await loadTrackedRepositories()

  return (
    <AppProviders>
      <div className="bg-sidebar tablet:grid-cols-[60px_minmax(0,1fr)] desktop:grid-cols-[216px_minmax(0,1fr)] max-tablet:grid-rows-[auto_minmax(0,1fr)] grid h-dvh grid-cols-[minmax(0,1fr)]">
        <Sidebar scanButton={<ScanButton hasRepositories={trackedRepositories.length > 0} />} />
        <main className="bg-background max-tablet:mx-1.5 max-tablet:mt-0 max-tablet:mb-1.5 m-2 ml-0 min-h-0 min-w-0 overflow-hidden rounded-[14px] border">
          {children}
        </main>
      </div>
      <ShortcutsHelp />
    </AppProviders>
  )
}
