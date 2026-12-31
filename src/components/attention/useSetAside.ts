import { restoreAction, setAsideAction } from '@src/actions/setAsides'
import { useNavigateWhileMounted } from '@src/components/forms/useNavigateWhileMounted'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import type { RequiredAction } from '@src/domain/attention'
import { listAdvisoryIds } from '@src/domain/attention'
import type { SetAsideOutcome } from '@src/domain/setAside'
import { PATHS } from '@src/paths'

type SetAsideRequest = {
  readonly isPending: boolean
  readonly save: (outcome: SetAsideOutcome, confirmation: string) => void
}

export function useSetAside(action: RequiredAction): SetAsideRequest {
  const { id, level } = action
  const { send, isPending } = useRequest()
  const navigate = useNavigateWhileMounted()
  const notify = useNotify()

  function save(outcome: SetAsideOutcome, confirmation: string): void {
    send(
      () =>
        setAsideAction({
          actionId: id,
          level,
          knownAdvisories: listAdvisoryIds(action),
          ...outcome,
        }),
      {
        onDone: () => {
          navigate(PATHS.toDo.list)
          notify(confirmation, () => restoreAction(id))
        },
      },
    )
  }

  return { isPending, save }
}
