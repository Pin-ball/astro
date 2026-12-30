import { editProject } from '@src/actions/projects'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { Button } from '@src/components/ui/Button'
import { useTranslations } from 'next-intl'

export function PauseButton({ projectId }: { projectId: string }) {
  const t = useTranslations('ToDo')
  const notify = useNotify()
  const { send, isPending } = useRequest()

  function pause(): void {
    send(() => editProject({ id: projectId, state: 'paused' }), {
      onDone: () => notify(t('paused'), () => editProject({ id: projectId, state: 'active' })),
    })
  }

  return (
    <Button disabled={isPending} onClick={pause}>
      {t('pause')}
    </Button>
  )
}
