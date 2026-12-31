import { requireOwner } from '@src/access/requireOwner'
import { AppProviders } from '@src/app/AppProviders'
import { loadActions, loadSearchContent, loadTrackedRepositories } from '@src/app/loaders'
import { Commands } from '@src/components/commands/Commands'
import { SearchButton } from '@src/components/commands/SearchButton'
import { AppFrame } from '@src/components/layout/AppFrame'
import { ListWidthProvider } from '@src/components/layout/ListWidthProvider'
import { Sidebar } from '@src/components/layout/Sidebar'
import { ScanButton } from '@src/components/scanning/ScanButton'
import { readPreferences } from '@src/preferences/readPreferences'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  await requireOwner()
  const [trackedRepositories, { pending }, searchContent, { sidebar, listWidth }] =
    await Promise.all([
      loadTrackedRepositories(),
      loadActions(),
      loadSearchContent(),
      readPreferences(),
    ])

  const hasRepositories = trackedRepositories.length > 0

  return (
    <AppProviders>
      <Commands {...searchContent} actions={pending} hasRepositories={hasRepositories}>
        <AppFrame
          initialSidebar={sidebar}
          sidebar={
            <Sidebar
              criticalCount={pending.filter(({ level }) => level === 'critical').length}
              searchButton={<SearchButton />}
              scanButton={<ScanButton hasRepositories={hasRepositories} />}
            />
          }
        >
          <ListWidthProvider initialWidth={listWidth}>{children}</ListWidthProvider>
        </AppFrame>
      </Commands>
    </AppProviders>
  )
}
