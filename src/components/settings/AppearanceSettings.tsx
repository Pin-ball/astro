'use client'

import { chooseLocale, chooseTheme, followBrowserLocale } from '@src/actions/preferences'
import { Block } from '@src/components/detail/Block'
import { Detail } from '@src/components/detail/Detail'
import { DetailHeader } from '@src/components/detail/DetailHeader'
import { Tile } from '@src/components/ui/Tile'
import { LOCALES } from '@src/i18n/locale'
import { PATHS } from '@src/paths'
import type { Preferences } from '@src/preferences/readPreferences'
import { THEMES } from '@src/preferences/theme'
import { SunMoon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ChoiceCards } from './ChoiceCards'
import { ThemePreview } from './ThemePreview'

const BROWSER_LOCALE = 'browser'

const LOCALE_NAMES = { en: 'English', fr: 'Français' }

export function AppearanceSettings({ theme, locale }: Preferences) {
  const t = useTranslations('Settings')

  return (
    <Detail title={t('appearance')} parent={{ href: PATHS.settings.list, label: t('title') }}>
      <DetailHeader
        tile={
          <Tile size="large">
            <SunMoon />
          </Tile>
        }
        title={t('appearance')}
        subtitle={t('scope')}
      />
      <Block title={t('theme')}>
        <ChoiceCards
          label={t('theme')}
          choices={THEMES.map((value) => ({
            value,
            label: t(`themes.${value}`),
            preview: <ThemePreview theme={value} />,
          }))}
          value={theme}
          onChoose={chooseTheme}
        />
      </Block>
      <Block title={t('language')}>
        <ChoiceCards
          label={t('language')}
          choices={[
            { value: BROWSER_LOCALE, label: t('browserLanguage') },
            ...LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] })),
          ]}
          value={locale ?? BROWSER_LOCALE}
          onChoose={(value) =>
            value === BROWSER_LOCALE ? followBrowserLocale() : chooseLocale(value)
          }
        />
      </Block>
    </Detail>
  )
}
