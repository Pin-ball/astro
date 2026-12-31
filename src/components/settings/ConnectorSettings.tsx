import { ConnectorRow } from '@src/components/connectors/ConnectorRow'
import {
  GUIDED_PLATFORMS,
  isGuidedPlatform,
  UPCOMING_PLATFORMS,
} from '@src/components/connectors/connectionGuides'
import { Block } from '@src/components/detail/Block'
import { Card } from '@src/components/detail/Card'
import { CardRow } from '@src/components/detail/CardRow'
import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { ServiceIcon } from '@src/components/icons/ServiceIcon'
import { Tile } from '@src/components/ui/Tile'
import type { Connection } from '@src/domain/connection'
import { PATHS } from '@src/paths'
import { Plug } from 'lucide-react'
import { useTranslations } from 'next-intl'

type ConnectorSettingsProps = {
  readonly connections: readonly Connection[]
}

export function ConnectorSettings({ connections }: ConnectorSettingsProps) {
  const t = useTranslations()

  const upcoming = connections.filter(({ catalogKey }) =>
    UPCOMING_PLATFORMS.includes(catalogKey ?? ''),
  )
  const others = connections.filter(
    (connection) =>
      !isGuidedPlatform(connection.catalogKey ?? '') && !upcoming.includes(connection),
  )

  return (
    <Detail
      title={t('Settings.connectors')}
      parent={{ href: PATHS.settings.list, label: t('Settings.title') }}
    >
      <DetailHeader
        tile={
          <Tile size="large">
            <Plug />
          </Tile>
        }
        title={t('Settings.connectors')}
        subtitle={t('Connectors.scope')}
      />
      <div className="mt-8">
        <Card>
          {GUIDED_PLATFORMS.map((platform) => {
            const connection = connections.find(({ catalogKey }) => catalogKey === platform)

            return (
              connection && (
                <ConnectorRow key={platform} platform={platform} connection={connection} />
              )
            )
          })}
        </Card>
      </div>
      <Block title={t('Connectors.upcoming')} count={upcoming.length}>
        <Card>
          {upcoming.map((connection) => (
            <CardRow key={connection.name}>
              <ServiceIcon service={connection} />
              <span className="flex-1 font-medium">{connection.name}</span>
              <span className="text-muted-foreground min-w-0 truncate text-[13px]">
                {connection.projectNames.join(', ')}
              </span>
            </CardRow>
          ))}
        </Card>
      </Block>
      <Block title={t('Connectors.others')} count={others.length}>
        <p className="text-muted-foreground">{others.map(({ name }) => name).join(', ')}</p>
      </Block>
    </Detail>
  )
}
