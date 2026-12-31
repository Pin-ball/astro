import { loadActions, needsWelcome } from '@src/app/loaders'
import { EmptyState } from '@src/components/ui/EmptyState'
import { PATHS } from '@src/paths'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { LoadedAction } from './LoadedAction'

export default async function ToDoPage() {
  const {
    pending: [firstAction],
    foundAgainIds,
  } = await loadActions()
  if (firstAction) {
    const isFoundAgain = foundAgainIds.includes(firstAction.id)
    return <LoadedAction action={firstAction} isFoundAgain={isFoundAgain} />
  }

  if (await needsWelcome()) redirect(PATHS.welcome)

  const t = await getTranslations('ToDo')

  return <EmptyState title={t('empty')} description={t('emptyDescription')} />
}
