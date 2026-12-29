import { requireOwner } from '@src/access/requireOwner'
import { Providers } from '@src/components/layout/Providers'
import { ScanProvider } from '@src/components/scanning/ScanProvider'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { loadLatestScan } from './loaders'

type AppProvidersProps = {
  readonly isScanSummaryHidden?: boolean
  readonly children: ReactNode
}

export async function AppProviders({ isScanSummaryHidden = false, children }: AppProvidersProps) {
  await requireOwner()

  return (
    <NextIntlClientProvider>
      <Providers>
        <ScanProvider latestScan={await loadLatestScan()} isSummaryHidden={isScanSummaryHidden}>
          {children}
        </ScanProvider>
      </Providers>
    </NextIntlClientProvider>
  )
}
