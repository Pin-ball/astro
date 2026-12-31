import { useScanning } from '@src/components/scanning/ScanProvider'
import { PATHS } from '@src/paths'
import { Plus, ScanSearch } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { SearchEntry } from './searchEntries'

export type Command = SearchEntry & { readonly run: () => void }

export function useCommands(hasRepositories: boolean): Command[] {
  const t = useTranslations()
  const router = useRouter()
  const { isRunning, start } = useScanning()

  const scan: Command = {
    id: 'scan',
    group: 'commands',
    title: t('Search.scan'),
    icon: <ScanSearch />,
    run: start,
  }

  return [
    ...(hasRepositories && !isRunning ? [scan] : []),
    {
      id: 'new-project',
      group: 'commands',
      title: t('Projects.add'),
      icon: <Plus />,
      run: () => router.push(PATHS.projects.new),
    },
    {
      id: 'new-service',
      group: 'commands',
      title: t('Services.add'),
      icon: <Plus />,
      run: () => router.push(PATHS.services.new),
    },
  ]
}
