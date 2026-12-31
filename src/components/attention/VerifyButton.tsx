import { useScanning } from '@src/components/scanning/ScanProvider'
import { Button } from '@src/components/ui/Button'
import type { Project } from '@src/domain/project'
import { ScanSearch } from 'lucide-react'
import { useTranslations } from 'next-intl'

type VerifyButtonProps = {
  readonly projects: readonly Pick<Project, 'id' | 'name'>[]
}

export function VerifyButton({ projects }: VerifyButtonProps) {
  const t = useTranslations('Scans')
  const { isRunning, rescan } = useScanning()
  if (projects.length === 0) return null

  return (
    <Button disabled={isRunning} onClick={() => rescan(projects)}>
      <ScanSearch />
      {t('verify')}
    </Button>
  )
}
