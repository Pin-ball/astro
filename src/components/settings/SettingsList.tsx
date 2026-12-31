'use client'

import { ListRow } from '@src/components/list/ListRow'
import { Tile } from '@src/components/ui/Tile'
import { PATHS } from '@src/paths'
import type { Theme } from '@src/preferences/theme'
import { CircleUser, GitBranch, Plug, SunMoon } from 'lucide-react'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'

type SettingsListProps = {
  readonly theme: Theme
  readonly repositoryCount: number
  readonly connectorCount: number
  readonly accountName: string
}

export function SettingsList({
  theme,
  repositoryCount,
  connectorCount,
  accountName,
}: SettingsListProps) {
  const t = useTranslations('Settings')
  const segment = useSelectedLayoutSegment()
  const hasRepositories = repositoryCount > 0

  return (
    <div className="px-2">
      <ListRow
        href={PATHS.settings.repositories}
        tile={
          <Tile>
            <GitBranch />
          </Tile>
        }
        title={t('repositories')}
        subtitle={t('repositoryCount', { count: repositoryCount })}
        isCurrent={segment === 'repositories'}
        isShownByDefault={segment === null && hasRepositories}
      />
      <ListRow
        href={PATHS.settings.connectors}
        tile={
          <Tile>
            <Plug />
          </Tile>
        }
        title={t('connectors')}
        subtitle={t('connectorCount', { count: connectorCount })}
        isCurrent={segment === 'connectors'}
        isShownByDefault={false}
      />
      <ListRow
        href={PATHS.settings.appearance}
        tile={
          <Tile>
            <SunMoon />
          </Tile>
        }
        title={t('appearance')}
        subtitle={t(`themes.${theme}`)}
        isCurrent={segment === 'appearance'}
        isShownByDefault={segment === null && !hasRepositories}
      />
      <ListRow
        href={PATHS.settings.account}
        tile={
          <Tile>
            <CircleUser />
          </Tile>
        }
        title={t('account')}
        subtitle={accountName}
        isCurrent={segment === 'account'}
        isShownByDefault={false}
      />
    </div>
  )
}
