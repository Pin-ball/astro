import { decideAction, restoreAction } from '@src/actions/actionDecisions'
import { useNavigateWhileMounted } from '@src/components/forms/useNavigateWhileMounted'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import type { DecisionOutcome } from '@src/domain/actionDecision'
import type { RequiredAction } from '@src/domain/attention'
import { listAdvisoryIds } from '@src/domain/attention'
import { PATHS } from '@src/paths'

type DecisionRequest = {
  readonly isPending: boolean
  readonly save: (outcome: DecisionOutcome, confirmation: string) => void
}

export function useDecision(action: RequiredAction): DecisionRequest {
  const { id, level } = action
  const { send, isPending } = useRequest()
  const navigate = useNavigateWhileMounted()
  const notify = useNotify()

  function save(outcome: DecisionOutcome, confirmation: string): void {
    send(
      () =>
        decideAction({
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
