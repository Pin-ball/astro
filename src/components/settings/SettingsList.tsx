'use client'

import { ListRow } from '@src/components/list/ListRow'
import { Tile } from '@src/components/ui/Tile'
import { PATHS } from '@src/paths'
import type { Theme } from '@src/preferences/theme'
import { GitBranch, SunMoon } from 'lucide-react'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'

type SettingsListProps = {
  readonly theme: Theme
  readonly repositoryCount: number
}

export function SettingsList({ theme, repositoryCount }: SettingsListProps) {
  const t = useTranslations('Settings')
  const segment = useSelectedLayoutSegment()

  return (
    <div className="px-2">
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
        isShownByDefault={segment === null}
      />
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
        isShownByDefault={false}
      />
    </div>
  )
}
