import { decideAction, restoreAction } from '@src/actions/actionDecisions'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { ActionDecision } from '@src/domain/actionDecision'
import { Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function RestoreButton({ decision }: { decision: ActionDecision }) {
  const t = useTranslations('SetAside')
  const notify = useNotify()
  const { send, isPending } = useRequest()

  function restore(): void {
    send(() => restoreAction(decision.actionId), {
      onDone: () => notify(t('restored'), () => decideAction(decision)),
    })
  }

  return (
    <Button disabled={isPending} onClick={restore}>
      <Undo2 />
      {t('restore')}
    </Button>
  )
}
