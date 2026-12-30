import { IconCount } from '@src/components/ui/IconCount'
import { Package } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function PackageCount({ count }: { count: number }) {
  const t = useTranslations('Security')

  return <IconCount icon={<Package />} count={count} label={t('packageCount', { count })} />
}
