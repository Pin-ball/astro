import { loadProjects, loadServices } from '@src/app/loaders'
import { ActionDetail } from '@src/components/attention/ActionDetail'
import type { RequiredAction } from '@src/domain/attention'
import { projectsOf } from '@src/domain/attention'
import { listKnownServices } from '@src/domain/service'
import type { SetAside } from '@src/domain/setAside'

type LoadedActionProps = {
  readonly action: RequiredAction
  readonly setAside?: SetAside
  readonly isFoundAgain?: boolean
}

export async function LoadedAction({ action, setAside, isFoundAgain = false }: LoadedActionProps) {
  const [projects, services] = await Promise.all([loadProjects(), loadServices()])
  const [actionProject] = projectsOf(action)

  return (
    <ActionDetail
      key={action.id}
      action={action}
      setAside={setAside}
      isFoundAgain={isFoundAgain}
      project={projects.find(({ id }) => id === actionProject?.id)}
      services={listKnownServices(services)}
    />
  )
}
