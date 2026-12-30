import { IconCount } from '@src/components/ui/IconCount'
import { Bug } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function AdvisoryCount({ count }: { count: number }) {
  const t = useTranslations('Security')

  return <IconCount icon={<Bug />} count={count} label={t('advisoryCount', { count })} />
}
