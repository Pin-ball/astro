'use client'

import { PATHS } from '@src/paths'
import type { Theme } from '@src/preferences/theme'
import { SunMoon } from 'lucide-react'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ListRow } from '../list/ListRow'
import { Tile } from '../ui/Tile'

export function SettingsList({ theme }: { theme: Theme }) {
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
    </div>
  )
}
