'use client'

import { RepositoryNotices } from '@src/components/repositories/RepositoryNotices'
import { useRepositoryChoice } from '@src/components/repositories/useRepositoryChoice'
import { Button } from '@src/components/ui/Button'
import type { RepositoryOffer } from '@src/domain/repositoryOffer'
import { PATHS } from '@src/paths'
import { useTranslations } from 'next-intl'
import { OtherRepositories } from './OtherRepositories'
import { SuggestedRepositories } from './SuggestedRepositories'
import { WelcomeScreen } from './WelcomeScreen'

type RepositoryChoiceProps = {
  readonly offer: RepositoryOffer
  readonly hasProjects: boolean
}

export function RepositoryChoice({ offer, hasProjects }: RepositoryChoiceProps) {
  const t = useTranslations()
  const { rows } = offer
  const { chosenKeys, isPending, choose, toggle, save } = useRepositoryChoice(rows)
  const suggestedRows = rows.filter(({ isSuggested }) => isSuggested)
  const otherRows = rows.filter(({ isSuggested }) => !isSuggested)

  return (
    <WelcomeScreen
      title={t('Welcome.title')}
      subtitle={
        <>
          <p>{t('Welcome.description')}</p>
          <p>{t('Repositories.scope')}</p>
        </>
      }
      footer={
        <>
          {rows.length > 0 && (
            <Button
              variant="primary"
              size="large"
              disabled={isPending || chosenKeys.size === 0}
              onClick={save}
            >
              {chosenKeys.size === 0
                ? t('Repositories.chooseOne')
                : t('Welcome.submit', { count: chosenKeys.size })}
            </Button>
          )}
          <Button
            href={hasProjects ? PATHS.projects.list : PATHS.projects.new}
            variant="ghost"
            size="large"
          >
            {t(hasProjects ? 'Welcome.openProjects' : 'Welcome.addByHand')}
          </Button>
        </>
      }
    >
      <RepositoryNotices {...offer} />
      {suggestedRows.length > 0 && (
        <SuggestedRepositories
          rows={suggestedRows}
          chosenKeys={chosenKeys}
          onToggle={toggle}
          onChooseAll={(isChosen) =>
            choose(
              suggestedRows.map(({ key }) => key),
              isChosen,
            )
          }
        />
      )}
      {otherRows.length > 0 && (
        <OtherRepositories
          rows={otherRows}
          chosenKeys={chosenKeys}
          isOpenByDefault={suggestedRows.length === 0}
          onToggle={toggle}
        />
      )}
    </WelcomeScreen>
  )
}
