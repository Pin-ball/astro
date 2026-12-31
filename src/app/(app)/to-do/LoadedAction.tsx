import { loadProjects, loadServices } from '@src/app/loaders'
import { ActionDetail } from '@src/components/attention/ActionDetail'
import type { ActionDecision } from '@src/domain/actionDecision'
import type { RequiredAction } from '@src/domain/attention'
import { projectsOf } from '@src/domain/attention'
import { isScannable } from '@src/domain/project'
import { listKnownServices } from '@src/domain/service'

type LoadedActionProps = {
  readonly action: RequiredAction
  readonly decision?: ActionDecision
  readonly isFoundAgain?: boolean
}

export async function LoadedAction({ action, decision, isFoundAgain = false }: LoadedActionProps) {
  const [projects, services] = await Promise.all([loadProjects(), loadServices()])
  const projectIds = projectsOf(action).map(({ id }) => id)
  const scannableProjects = projects
    .filter((project) => projectIds.includes(project.id) && isScannable(project))
    .map(({ id, name }) => ({ id, name }))

  return (
    <ActionDetail
      key={action.id}
      action={action}
      decision={decision}
      isFoundAgain={isFoundAgain}
      project={projects.find(({ id }) => id === projectIds[0])}
      scannableProjects={scannableProjects}
      services={listKnownServices(services)}
    />
  )
}
