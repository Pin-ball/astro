import type { SupportAlert } from '@src/domain/security'
import type { RuntimeProduct } from '@src/domain/supportEnd'
import { joinDetails } from '@src/lib/joinDetails'
import { useFormatter, useTranslations } from 'next-intl'

type SupportDescription = {
  readonly name: string
  readonly detail: string
}

const PRODUCT_NAMES: Record<RuntimeProduct, string> = { nodejs: 'Node.js', nextjs: 'Next.js' }

export function useSupportDescription(): (alert: SupportAlert) => SupportDescription {
  const t = useTranslations('Security')
  const format = useFormatter()

  return ({ product, version, endsAt, advisedVersion, isOver }) => {
    const date = format.dateTime(endsAt, { dateStyle: 'long', timeZone: 'UTC' })

    return {
      name: `${PRODUCT_NAMES[product]} ${version}`,
      detail: joinDetails([
        t(isOver ? 'supportEnded' : 'supportEnds', { date }),
        advisedVersion && t('advisedVersion', { version: advisedVersion }),
      ]),
    }
  }
}
