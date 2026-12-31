import { useScanning } from '@src/components/scanning/ScanProvider'
import { IconButton } from '@src/components/ui/IconButton'
import type { Project } from '@src/domain/project'
import { isScannable } from '@src/domain/project'
import { ScanSearch } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function ScanProjectButton({ project }: { project: Project }) {
  const t = useTranslations('Scans')
  const { isRunning, rescan } = useScanning()
  if (!isScannable(project)) return null

  return (
    <IconButton label={t('project')} disabled={isRunning} onClick={() => rescan([project])}>
      <ScanSearch />
    </IconButton>
  )
}
