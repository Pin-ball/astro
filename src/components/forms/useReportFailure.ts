import { toastManager } from '@src/components/ui/toastManager'
import { unstable_rethrow, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

export function useReportFailure(): (error: unknown) => void {
  const t = useTranslations('Actions')
  const router = useRouter()

  return (error) => {
    unstable_rethrow(error)
    toastManager.add({ title: t('failed') })
    router.refresh()
  }
}
