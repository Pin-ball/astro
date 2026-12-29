import { CardRow } from '@src/components/detail/CardRow'
import { ExternalLink } from '@src/components/ui/ExternalLink'
import type { LiveEnvironment } from '@src/domain/deployment'
import { useTranslations } from 'next-intl'
import { DeploymentLine } from './DeploymentLine'

type EnvironmentRowProps = {
  readonly environment: LiveEnvironment
  readonly isUpToDate: boolean
  readonly isOnlineHidden: boolean
}

export function EnvironmentRow({ environment, isUpToDate, isOnlineHidden }: EnvironmentRowProps) {
  const t = useTranslations('Versions')
  const { name, latest, online } = environment
  const onlineLabel = isUpToDate ? t('upToDate') : t('online')

  return (
    <CardRow>
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="font-medium wrap-anywhere">
          {online?.address ? <ExternalLink href={online.address}>{name}</ExternalLink> : name}
        </span>
        {!isOnlineHidden && (
          <DeploymentLine
            label={online ? onlineLabel : t('unknown')}
            deployment={online}
            className="text-muted-foreground"
          />
        )}
        {latest.status === 'failed' && (
          <DeploymentLine label={t('failed')} deployment={latest} className="text-warning" />
        )}
        {latest.status === 'pending' && (
          <DeploymentLine label={t('deploying')} deployment={latest} />
        )}
      </div>
    </CardRow>
  )
}
