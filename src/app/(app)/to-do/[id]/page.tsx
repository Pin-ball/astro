import { LoadedAction } from '@src/app/(app)/to-do/LoadedAction'
import { loadActions } from '@src/app/loaders'
import { PATHS } from '@src/paths'
import { redirect } from 'next/navigation'

export default async function ActionPage({ params }: PageProps<'/to-do/[id]'>) {
  const [{ id }, { pending, decided, foundAgainIds }] = await Promise.all([params, loadActions()])
  const decidedAction = decided.find(({ action }) => action.id === id)
  if (decidedAction) return <LoadedAction {...decidedAction} />

  const action = pending.find((candidate) => candidate.id === id)
  if (!action) redirect(PATHS.toDo.list)

  return <LoadedAction action={action} isFoundAgain={foundAgainIds.includes(id)} />
}
