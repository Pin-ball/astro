import { restoreAction, setAsideAction } from '@src/actions/setAsides'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import type { SetAside } from '@src/domain/setAside'
import { Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'

export function RestoreButton({ setAside }: { setAside: SetAside }) {
  const t = useTranslations('SetAside')
  const notify = useNotify()
  const { send, isPending } = useRequest()

  function restore(): void {
    send(() => restoreAction(setAside.actionId), {
      onDone: () => notify(t('restored'), () => setAsideAction(setAside)),
    })
  }

  return (
    <Button disabled={isPending} onClick={restore}>
      <Undo2 />
      {t('restore')}
    </Button>
  )
}
