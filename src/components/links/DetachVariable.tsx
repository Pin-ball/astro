import { detachVariable } from '@src/actions/questions'
import { useNotify } from '@src/components/forms/useNotify'
import { useRequest } from '@src/components/forms/useRequest'
import { IconButton } from '@src/components/ui/IconButton'
import { Unlink } from 'lucide-react'
import { useTranslations } from 'next-intl'

type DetachVariableProps = {
  readonly questionId: string
  readonly variable: string
}

export function DetachVariable({ questionId, variable }: DetachVariableProps) {
  const t = useTranslations('Questions')
  const notify = useNotify()
  const { send, isPending } = useRequest()

  function detach(): void {
    send(() => detachVariable(questionId), {
      onDone: () => notify(t('reopened', { variable })),
    })
  }

  return (
    <IconButton
      label={t('detach', { variable })}
      disabled={isPending}
      className="size-6 [&_svg]:size-3.25"
      onClick={detach}
    >
      <Unlink />
    </IconButton>
  )
}
