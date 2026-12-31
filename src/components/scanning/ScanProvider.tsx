'use client'

import { launchRescan, launchScan } from '@src/actions/scans'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import type { Project } from '@src/domain/project'
import type { Scan } from '@src/domain/scan'
import { mostAdvancedScan } from '@src/domain/scan'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { createContext, use, useEffect, useEffectEvent, useState } from 'react'
import { followScan } from './followScan'
import type { RescanTarget } from './useScanSummary'
import { useRescanSummary, useScanSummary } from './useScanSummary'

type Scanning = {
  readonly scan: Scan | undefined
  readonly isRunning: boolean
  readonly start: () => void
  readonly rescan: (projects: readonly Pick<Project, 'id' | 'name'>[]) => void
  readonly follow: (scanId: string) => void
}

type ScanProviderProps = {
  readonly latestScan: Scan | undefined
  readonly isSummaryHidden: boolean
  readonly children: ReactNode
}

type FollowedScan = {
  readonly scanId: string
  readonly rescan?: RescanTarget
}

const ScanContext = createContext<Scanning | undefined>(undefined)

export function useScanning(): Scanning {
  const scanning = use(ScanContext)
  if (!scanning) throw new Error('useScanning needs a ScanProvider')

  return scanning
}

export function ScanProvider({ latestScan, isSummaryHidden, children }: ScanProviderProps) {
  const t = useTranslations('Scans')
  const router = useRouter()
  const notify = useNotify()
  const describeScan = useScanSummary()
  const describeRescan = useRescanSummary()
  const { send, isPending } = useRequest()
  const [followed, setFollowed] = useState<FollowedScan | undefined>(
    latestScan?.finishedAt === null ? { scanId: latestScan.id } : undefined,
  )
  const [progress, setProgress] = useState<Scan>()

  const stopFollowing = useEffectEvent((finishedScan?: Scan) => {
    setFollowed(undefined)
    if (!finishedScan) notify(t('interrupted'))
    else if (followed?.rescan) notify(describeRescan(finishedScan, followed.rescan))
    else if (!isSummaryHidden) notify(describeScan(finishedScan))
    router.refresh()
  })

  useEffect(() => {
    if (!followed) return

    const controller = new AbortController()
    followScan(followed.scanId, {
      signal: controller.signal,
      onProgress: (scan) => setProgress((current) => mostAdvancedScan(current, scan)),
    }).then(
      (scan) => {
        controller.abort()
        stopFollowing(scan)
      },
      () => {
        if (controller.signal.aborted) return

        controller.abort()
        stopFollowing()
      },
    )

    return () => controller.abort()
  }, [followed])

  function follow(scanId: string): void {
    setFollowed({ scanId })
  }

  return (
    <ScanContext
      value={{
        scan: mostAdvancedScan(latestScan, progress),
        isRunning: isPending || followed !== undefined,
        start: () => send(launchScan, { onDone: follow }),
        rescan: (projects) =>
          send(() => launchRescan(projects.map(({ id }) => id)), {
            onDone: ({ scanId, repositoryIds, platforms }) => {
              setProgress(undefined)
              setFollowed({
                scanId,
                rescan: { repositoryIds, platforms, names: projects.map(({ name }) => name) },
              })
            },
          }),
        follow,
      }}
    >
      {children}
    </ScanContext>
  )
}
