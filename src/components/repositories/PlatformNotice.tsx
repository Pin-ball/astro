import { RefreshButton } from '@src/components/layout/RefreshButton'
import { Button } from '@src/components/ui/Button'
import type { ConnectorFailure } from '@src/domain/scan'
import { describePlatform } from '@src/domain/service'
import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'

type PlatformNoticeProps = {
  readonly platform: string
  readonly failure?: ConnectorFailure
}

const TOKEN_PAGES = new Map([['github', 'https://github.com/settings/personal-access-tokens/new']])

export function PlatformNotice({ platform, failure }: PlatformNoticeProps) {
  const t = useTranslations()
  const { name } = describePlatform(platform)
  const needsToken = failure === undefined || failure === 'unauthorized' || failure === 'forbidden'
  const tokenPage = needsToken ? TOKEN_PAGES.get(platform) : undefined

  return (
    <div role="alert" className="bg-card mt-7 grid justify-items-start gap-3 rounded-xl border p-4">
      <div>
        <p className="font-medium">
          {failure === undefined
            ? t('Repositories.tokenMissing', { platform: name })
            : t('Repositories.unread', { platform: name, reason: t(`Scans.failures.${failure}`) })}
        </p>
        {tokenPage && <p className="text-muted-foreground mt-1">{t('Repositories.tokenHelp')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {tokenPage && (
          <Button href={tokenPage} target="_blank" rel="noreferrer">
            <ExternalLink />
            {t('Repositories.createToken')}
          </Button>
        )}
        {failure !== undefined && <RefreshButton label={t('Actions.retry')} />}
      </div>
    </div>
  )
}
