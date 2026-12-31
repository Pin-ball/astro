import { ConnectionSteps } from '@src/components/connectors/ConnectionSteps'
import { isGuidedPlatform } from '@src/components/connectors/connectionGuides'
import { RefreshButton } from '@src/components/layout/RefreshButton'
import type { ConnectorFailure } from '@src/domain/scan'
import { describePlatform } from '@src/domain/service'
import { useTranslations } from 'next-intl'

type PlatformNoticeProps = {
  readonly platform: string
  readonly failure: ConnectorFailure
}

export function PlatformNotice({ platform, failure }: PlatformNoticeProps) {
  const t = useTranslations()
  const { name } = describePlatform(platform)
  const needsToken = failure === 'unauthorized' || failure === 'forbidden'
  const retryButton = <RefreshButton label={t('Actions.retry')} />

  return (
    <div role="alert" className="bg-card mt-7 grid justify-items-start gap-3 rounded-xl border p-4">
      <p className="font-medium">
        {t('Repositories.unread', { platform: name, reason: t(`Scans.failures.${failure}`) })}
      </p>
      {needsToken && isGuidedPlatform(platform) ? (
        <ConnectionSteps platform={platform}>{retryButton}</ConnectionSteps>
      ) : (
        retryButton
      )}
    </div>
  )
}
