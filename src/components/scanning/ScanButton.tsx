'use client'

import { SidebarItem } from '@src/components/layout/SidebarItem'
import { useAge } from '@src/components/ui/useAge'
import { LoaderCircle, ScanSearch } from 'lucide-react'
import { useScanning } from './ScanProvider'
import { useScanLabel } from './useScanLabel'

export function ScanButton({ hasRepositories }: { hasRepositories: boolean }) {
  const label = useScanLabel()
  const ageOf = useAge('short')
  const { scan, isRunning, start } = useScanning()

  if (isRunning) {
    return <SidebarItem label={label} icon={<LoaderCircle className="animate-spin" />} isDisabled />
  }

  if (!scan && !hasRepositories) return null

  return (
    <SidebarItem
      label={label}
      hint={scan?.finishedAt ? ageOf(new Date(scan.finishedAt)) : undefined}
      icon={<ScanSearch />}
      onClick={start}
    />
  )
}
