import { summarizeScan } from '@src/domain/scan'
import { useTranslations } from 'next-intl'
import { useScanning } from './ScanProvider'

export function useScanLabel(): string {
  const t = useTranslations('Scans')
  const { scan, isRunning } = useScanning()

  if (scan?.finishedAt !== null) return t(isRunning ? 'running' : 'start')
  if (!isRunning) return t('resume')

  const { finished, total } = summarizeScan(scan)

  return t('progress', { done: finished, total })
}
