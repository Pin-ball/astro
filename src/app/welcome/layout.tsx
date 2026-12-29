import { requireOwner } from '@src/access/requireOwner'
import { AppProviders } from '@src/app/AppProviders'

export default async function WelcomeLayout({ children }: LayoutProps<'/welcome'>) {
  await requireOwner()

  return (
    <AppProviders isScanSummaryHidden>
      <main className="bg-background h-dvh">{children}</main>
    </AppProviders>
  )
}
